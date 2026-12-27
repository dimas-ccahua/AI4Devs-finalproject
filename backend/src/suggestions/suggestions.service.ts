import {
  BadGatewayException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { notFound } from '../common/not-found';
import { PrismaService } from '../prisma/prisma.service';
import {
  AI_PROVIDER,
  AiUnavailableError,
  type AiProvider,
} from './ai/ai-provider';
import { GenerationLock } from './generation-lock';
import { RateLimiter } from './rate-limiter';
import { buildReferenceMap, type CompletedLesson } from './reference-map';
import { buildPrompt } from './suggestion-prompt';
import {
  validateSuggestions,
  type SuggestionView,
} from './suggestion.validator';
import {
  conflict,
  GenerationLimitException,
  unprocessable,
} from './suggestions.errors';
import {
  SUGGESTIONS_CONFIG,
  type SuggestionsConfig,
} from './suggestions.config';

export interface SuggestionsLimitView {
  maxRequests: number;
  windowSeconds: number;
}

export interface SuggestionsView {
  suggestions: SuggestionView[];
}

@Injectable()
export class SuggestionsService {
  private readonly logger = new Logger(SuggestionsService.name);
  private readonly limiter: RateLimiter;
  private readonly lock = new GenerationLock();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(AI_PROVIDER) private readonly ai: AiProvider,
    @Inject(SUGGESTIONS_CONFIG) private readonly config: SuggestionsConfig,
  ) {
    this.limiter = new RateLimiter(
      config.rateLimitMax,
      config.rateLimitWindowMs,
    );
  }

  // El límite configurado, nada más: no lee el contador, así que no revela
  // cuántas peticiones quedan ni consume ninguna.
  getLimit(): SuggestionsLimitView {
    return {
      maxRequests: this.config.rateLimitMax,
      windowSeconds: Math.ceil(this.config.rateLimitWindowMs / 1000),
    };
  }

  // Las lecciones citadas existen, siguen completadas y su título, su
  // descripción y el título de su bloque son los que se enviaron a la IA.
  private async citedLessonsUnchanged(
    suggestions: SuggestionView[],
    sent: CompletedLesson[],
  ): Promise<boolean> {
    const ids = [
      ...new Set(
        suggestions.flatMap((suggestion) =>
          suggestion.lessons.map((lesson) => lesson.id),
        ),
      ),
    ];
    const current = await this.prisma.lesson.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        title: true,
        description: true,
        completedAt: true,
        block: { select: { title: true } },
      },
    });
    const byId = new Map(current.map((lesson) => [lesson.id, lesson]));
    const sentById = new Map(sent.map((lesson) => [lesson.id, lesson]));
    return ids.every((id) => {
      const now = byId.get(id);
      const before = sentById.get(id);
      return (
        now !== undefined &&
        before !== undefined &&
        now.completedAt !== null &&
        now.title === before.title &&
        now.description === before.description &&
        now.block.title === before.blockTitle
      );
    });
  }

  // Orden: formación (404) → lecciones completadas (422) → tamaño (422) →
  // límite (429) → generación libre (409) → llamada. Todo lo anterior a la
  // llamada responde sin llamar a la IA y sin consumir límite. Las dos últimas
  // comprobaciones y la reserva no tienen esperas entre medias.
  async suggest(formationId: string): Promise<SuggestionsView> {
    const formation = await this.prisma.formation.findUnique({
      where: { id: formationId },
      select: {
        name: true,
        type: true,
        category: true,
        blocks: {
          orderBy: { position: 'asc' },
          select: {
            title: true,
            lessons: {
              orderBy: { position: 'asc' },
              select: {
                id: true,
                title: true,
                description: true,
                completedAt: true,
              },
            },
          },
        },
      },
    });
    if (!formation) {
      throw notFound('Formation');
    }

    const completed: CompletedLesson[] = formation.blocks.flatMap((block) =>
      block.lessons
        .filter((lesson) => lesson.completedAt !== null)
        .map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          blockTitle: block.title,
        })),
    );
    if (completed.length === 0) {
      throw unprocessable(
        'NO_COMPLETED_LESSONS',
        'The formation has no completed lessons',
      );
    }

    const references = buildReferenceMap(completed);
    const prompt = buildPrompt(formation, references);
    if (prompt.inputChars > this.config.maxInputChars) {
      throw unprocessable(
        'CONTENT_TOO_LARGE',
        'The completed lessons exceed the maximum content that can be sent',
      );
    }

    if (!this.limiter.hasRoom()) {
      throw new GenerationLimitException(this.limiter.retryAfterSeconds());
    }
    if (!this.lock.tryAcquire()) {
      throw conflict(
        'GENERATION_IN_PROGRESS',
        'A generation is already in progress',
      );
    }
    const window = this.limiter.reserve();

    try {
      let raw: string;
      try {
        raw = await this.ai.generate({
          system: prompt.system,
          user: prompt.user,
          schema: prompt.schema,
        });
      } catch (error) {
        if (error instanceof AiUnavailableError) {
          // No llegó a generarse nada: no cuenta para el límite.
          this.limiter.refund(window);
          throw new ServiceUnavailableException(
            'Suggestions are not available',
          );
        }
        this.logger.warn('AI generation failed');
        throw new BadGatewayException('Suggestion generation failed');
      }

      const result = validateSuggestions(raw, references);
      if (!result.ok) {
        // Sin contenido de la IA ni de las lecciones en el registro.
        this.logger.warn(`AI response discarded: ${result.reason}`);
        throw new BadGatewayException('Suggestion generation failed');
      }

      // La generación puede durar hasta el tiempo de espera de la IA: antes de
      // devolver las ideas se comprueba que cada lección citada sigue existiendo,
      // completada y con el mismo contenido que se envió. Si no, se descarta la
      // respuesta entera. La petición ya llegó al proveedor, así que cuenta para
      // el límite. No es una transacción: acota la ventana, no la elimina.
      if (!(await this.citedLessonsUnchanged(result.suggestions, completed))) {
        this.logger.warn('AI response discarded: cited lessons changed');
        throw conflict(
          'CONTENT_CHANGED',
          'The cited lessons changed while the suggestions were generated; ' +
            'request them again',
        );
      }
      return { suggestions: result.suggestions };
    } finally {
      this.lock.release();
    }
  }
}
