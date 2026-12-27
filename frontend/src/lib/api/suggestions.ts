import { ApiError } from './api-error'
import { getAiTimeoutMs } from './config'
import { request } from './http'

// Una lección que respalda una idea, con el título de su bloque.
export interface SuggestionLesson {
  id: string
  title: string
  blockTitle: string
}

export interface Suggestion {
  title: string
  description: string
  expectedOutcome: string
  lessons: SuggestionLesson[]
}

// Qué impidió obtener ideas, según la respuesta de la API (spec
// `suggestions-ui`). Un tiempo límite, la red caída, un `502` o una respuesta
// con estructura incorrecta son `failed`: no hay «resultado incierto», porque
// pedir ideas no cambia ningún dato.
export type SuggestionsFailureKind =
  | 'noCompletedLessons'
  | 'tooLarge'
  | 'unavailable'
  | 'limit'
  | 'busy'
  | 'changed'
  | 'failed'

export class SuggestionsError extends Error {
  readonly kind: SuggestionsFailureKind
  // Solo con `limit`: segundos hasta poder volver a pedir.
  readonly retryAfterSeconds?: number

  constructor(kind: SuggestionsFailureKind, retryAfterSeconds?: number) {
    super(`Suggestions ${kind}`)
    this.name = 'SuggestionsError'
    this.kind = kind
    this.retryAfterSeconds = retryAfterSeconds
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const text = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== ''

const MAX_IDEAS = 3

function parseLesson(item: unknown): SuggestionLesson {
  if (!isRecord(item)) throw new ApiError('invalid')
  const { id, title, blockTitle } = item
  if (
    !text(id) ||
    typeof title !== 'string' ||
    typeof blockTitle !== 'string'
  ) {
    throw new ApiError('invalid')
  }
  return { id, title, blockTitle }
}

function parseSuggestion(item: unknown): Suggestion {
  if (!isRecord(item)) throw new ApiError('invalid')
  const { title, description, expectedOutcome, lessons } = item
  if (
    !text(title) ||
    !text(description) ||
    !text(expectedOutcome) ||
    !Array.isArray(lessons) ||
    lessons.length < 1
  ) {
    throw new ApiError('invalid')
  }
  return {
    title,
    description,
    expectedOutcome,
    lessons: lessons.map(parseLesson),
  }
}

// Una respuesta con la estructura incorrecta se rechaza entera: de 1 a 3 ideas,
// todos sus campos y al menos una lección por idea. Nunca se muestra una parte.
export function parseSuggestions(data: unknown): Suggestion[] {
  if (!isRecord(data) || !Array.isArray(data.suggestions)) {
    throw new ApiError('invalid')
  }
  const ideas: unknown[] = data.suggestions
  if (ideas.length < 1 || ideas.length > MAX_IDEAS) {
    throw new ApiError('invalid')
  }
  return ideas.map(parseSuggestion)
}

async function readBody(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return undefined
  }
}

type Outcome = { suggestions: Suggestion[] } | { error: SuggestionsError }

const fail = (kind: SuggestionsFailureKind, retryAfterSeconds?: number) => ({
  error: new SuggestionsError(kind, retryAfterSeconds),
})

// Pide ideas para la formación. Responde las ideas o lanza `SuggestionsError`;
// la cancelación del llamador se relanza tal cual (`AbortError`). El resultado
// de cada estado se devuelve desde el manejador y no se lanza: el cliente HTTP
// convertiría cualquier excepción que no sea suya en un «resultado incierto».
export async function requestSuggestions(
  formationId: string,
  signal?: AbortSignal,
): Promise<Suggestion[]> {
  let outcome: Outcome
  try {
    outcome = await request<Outcome>(
      `/formations/${encodeURIComponent(formationId)}/suggestions`,
      { method: 'POST', signal, timeoutMs: getAiTimeoutMs() },
      async (response): Promise<Outcome> => {
        const body = await readBody(response)
        if (response.status === 200) {
          if (body === undefined) throw new ApiError('invalid')
          return { suggestions: parseSuggestions(body) }
        }
        if (response.status === 422 && isRecord(body)) {
          if (body.reason === 'NO_COMPLETED_LESSONS') {
            return fail('noCompletedLessons')
          }
          if (body.reason === 'CONTENT_TOO_LARGE') return fail('tooLarge')
        }
        if (response.status === 429) {
          const seconds = isRecord(body) ? body.retryAfterSeconds : undefined
          return fail(
            'limit',
            typeof seconds === 'number' &&
              Number.isInteger(seconds) &&
              seconds > 0
              ? seconds
              : undefined,
          )
        }
        if (response.status === 409) {
          // Las lecciones citadas cambiaron mientras se generaba: el backend
          // descartó la respuesta y hay que pedirla de nuevo.
          return fail(
            isRecord(body) && body.reason === 'CONTENT_CHANGED'
              ? 'changed'
              : 'busy',
          )
        }
        if (response.status === 503) return fail('unavailable')
        return fail('failed')
      },
    )
  } catch (error) {
    if (signal?.aborted) throw error
    // Sin respuesta, tiempo límite, estructura incorrecta o falta de configuración.
    throw new SuggestionsError('failed')
  }
  if ('error' in outcome) throw outcome.error
  return outcome.suggestions
}

// El límite de peticiones de generación que tiene configurado el backend. Solo
// eso: la API no dice cuántas quedan, y la interfaz no lo calcula.
export interface SuggestionsLimit {
  maxRequests: number
  windowSeconds: number
}

const isPositiveInt = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0

// Información accesoria: si no se puede obtener o no tiene la forma esperada,
// devuelve `null` y la interfaz sencillamente no la muestra.
export async function getSuggestionsLimit(
  signal?: AbortSignal,
): Promise<SuggestionsLimit | null> {
  try {
    return await request<SuggestionsLimit | null>(
      '/suggestions/limit',
      { method: 'GET', signal },
      async (response) => {
        if (!response.ok) return null
        const body = await readBody(response)
        if (
          !isRecord(body) ||
          !isPositiveInt(body.maxRequests) ||
          !isPositiveInt(body.windowSeconds)
        ) {
          return null
        }
        return {
          maxRequests: body.maxRequests,
          windowSeconds: body.windowSeconds,
        }
      },
    )
  } catch {
    return null
  }
}
