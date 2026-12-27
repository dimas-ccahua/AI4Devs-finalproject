import { Inject, Injectable } from '@nestjs/common';
import {
  SUGGESTIONS_CONFIG,
  type SuggestionsConfig,
} from '../suggestions.config';
import {
  AiFailureError,
  AiUnavailableError,
  type AiProvider,
  type AiRequest,
} from './ai-provider';

// Errores de red al conectar: nadie escucha o no hay ruta. La petición no
// llegó a Ollama.
const CONNECT_ERRORS = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EHOSTUNREACH',
  'ENETUNREACH',
]);

// Se comprueba la forma y no `instanceof`: los errores de `fetch` pueden venir
// de otro contexto de ejecución (por ejemplo, el de Jest).
const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)[key]
    : undefined;

const isTimeout = (error: unknown): boolean =>
  field(error, 'name') === 'TimeoutError' ||
  field(error, 'name') === 'AbortError';

const causeCode = (error: unknown): unknown =>
  field(field(error, 'cause'), 'code');

// Adaptador de Ollama (`POST /api/chat`) con `fetch`, sin dependencias nuevas.
// Los mensajes de error no llevan la dirección, el modelo ni el texto de la IA.
@Injectable()
export class OllamaProvider implements AiProvider {
  constructor(
    @Inject(SUGGESTIONS_CONFIG) private readonly config: SuggestionsConfig,
  ) {}

  async generate(request: AiRequest): Promise<string> {
    let response: Response;
    try {
      response = await fetch(`${this.config.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.config.model,
          stream: false,
          // Documentado: `false` pide no devolver razonamiento. Si surte
          // efecto con este modelo se comprueba en la prueba real.
          think: false,
          format: request.schema,
          // El contexto por defecto de Ollama es de 4k tokens.
          options: { num_ctx: this.config.numCtx },
          messages: [
            { role: 'system', content: request.system },
            { role: 'user', content: request.user },
          ],
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs),
        // No se sigue ninguna redirección: los datos solo van a la dirección
        // configurada (loopback), nunca a otra a la que esta redirija.
        redirect: 'manual',
      });
    } catch (error) {
      if (!isTimeout(error) && CONNECT_ERRORS.has(String(causeCode(error)))) {
        throw new AiUnavailableError('AI not reachable');
      }
      throw new AiFailureError('AI request failed');
    }

    if (response.status >= 300 && response.status < 400) {
      void response.body?.cancel();
      throw new AiFailureError('AI responded with a redirect');
    }

    // Modelo ausente: Ollama responde 404. Es una convención que la
    // documentación no recoge; se comprueba en la prueba real.
    if (response.status === 404) {
      throw new AiUnavailableError('AI model not available');
    }
    if (!response.ok) {
      throw new AiFailureError('AI responded with an error');
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new AiFailureError('AI response unreadable');
    }
    // Una respuesta cortada nunca se acepta, aunque parezca completa: Ollama
    // marca `done_reason: "length"` cuando se queda sin tokens y `done: false`
    // si la generación no terminó. El validador la descartaría igualmente si
    // el JSON quedara incompleto; esto lo hace explícito.
    const result = payload as {
      done?: unknown;
      done_reason?: unknown;
      message?: { content?: unknown };
    } | null;
    if (result?.done === false || result?.done_reason === 'length') {
      throw new AiFailureError('AI response truncated');
    }
    // Solo `message.content`: el razonamiento (`message.thinking`) se ignora.
    const content = result?.message?.content;
    if (typeof content !== 'string' || content.trim() === '') {
      throw new AiFailureError('AI response empty');
    }
    return content;
  }
}
