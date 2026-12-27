import type { INestApplication } from '@nestjs/common';
import { createServer } from 'node:net';
import type { App } from 'supertest/types';
import {
  AI_PROVIDER,
  type AiProvider,
  type AiRequest,
} from './../src/suggestions/ai/ai-provider';
import {
  DEFAULT_SUGGESTIONS_CONFIG,
  SUGGESTIONS_CONFIG,
  type SuggestionsConfig,
} from './../src/suggestions/suggestions.config';
import { createApp } from './formations-app';
import { syllabusApi } from './syllabus-helpers';

// IA simulada de las pruebas e2e: registra lo que recibe y responde lo que se
// le indique. Nunca habla con Ollama.
export class FakeAi implements AiProvider {
  calls: AiRequest[] = [];
  behavior: (request: AiRequest) => Promise<string> | string = () =>
    answer([idea(['L1'])]);

  generate(request: AiRequest): Promise<string> {
    this.calls.push(request);
    return Promise.resolve(this.behavior(request));
  }

  reset(): void {
    this.calls = [];
    this.behavior = () => answer([idea(['L1'])]);
  }
}

export const idea = (lessons: string[], title = 'Una idea') => ({
  title,
  description: 'Una descripción breve',
  expectedOutcome: 'Algo funcionando',
  lessons,
});

export const answer = (ideas: unknown[]): string =>
  JSON.stringify({ suggestions: ideas });

export interface TestApp {
  app: INestApplication<App>;
  api: ReturnType<typeof syllabusApi>;
  fake: FakeAi;
  config: SuggestionsConfig;
}

// Arranca la aplicación con la IA simulada y una configuración editable: el
// servicio lee el máximo de caracteres en cada petición, pero el límite y su
// ventana se fijan al crear la aplicación.
export async function createSuggestionsApp(
  overrides: Partial<SuggestionsConfig> = {},
): Promise<TestApp> {
  const fake = new FakeAi();
  const config = { ...DEFAULT_SUGGESTIONS_CONFIG, ...overrides };
  const app = await createApp((builder) =>
    builder
      .overrideProvider(AI_PROVIDER)
      .useValue(fake)
      .overrideProvider(SUGGESTIONS_CONFIG)
      .useValue(config),
  );
  return { app, api: syllabusApi(app), fake, config };
}

export interface Seeded {
  formationId: string;
  blockId: string;
  // Tres lecciones de «Fundamentos»: A completada, B pendiente, C completada.
  a: string;
  b: string;
  c: string;
}

export async function complete(
  api: ReturnType<typeof syllabusApi>,
  lessonId: string,
  completed = true,
): Promise<void> {
  await api
    .http()
    .put(`/lessons/${lessonId}/completion`)
    .send({ completed })
    .expect(200);
}

export async function seed(
  api: ReturnType<typeof syllabusApi>,
): Promise<Seeded> {
  const formation = await api.prisma.formation.create({
    data: {
      name: 'Curso de TypeScript',
      type: 'COURSE',
      category: 'Programación',
      institution: 'Institución Secreta',
      url: 'https://ejemplo.test/curso-secreto',
    },
  });
  const blockId = await api.addBlock(formation.id, 'Fundamentos');
  const a = await api.addLesson(blockId, 'Variables', 'Tipos básicos');
  const b = await api.addLesson(blockId, 'Pendiente secreta');
  const c = await api.addLesson(blockId, 'Funciones');
  await complete(api, a);
  await complete(api, c);
  return { formationId: formation.id, blockId, a, b, c };
}

// Un puerto en el que no escucha nadie.
export function closedPort(): Promise<number> {
  return new Promise((resolve) => {
    const probe = createServer();
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => resolve(port));
    });
  });
}
