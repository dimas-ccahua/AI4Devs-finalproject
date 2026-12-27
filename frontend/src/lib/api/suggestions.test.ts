import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from './api-error'
import {
  getAiTimeoutMs,
  getTimeoutMs,
  DEFAULT_AI_TIMEOUT_MS,
  DEFAULT_TIMEOUT_MS,
} from './config'
import {
  getSuggestionsLimit,
  parseSuggestions,
  requestSuggestions,
  SuggestionsError,
} from './suggestions'

const lesson = { id: 'l1', title: 'Variables', blockTitle: 'Fundamentos' }
const idea = (overrides: Record<string, unknown> = {}) => ({
  title: 'Una app',
  description: 'Una descripción breve',
  expectedOutcome: 'Algo funcionando',
  lessons: [lesson],
  ...overrides,
})
const body = (...ideas: unknown[]) => ({ suggestions: ideas })

describe('parseSuggestions', () => {
  it.each([1, 2, 3])('acepta %i ideas', (n) => {
    const result = parseSuggestions(
      body(...Array.from({ length: n }, () => idea())),
    )
    expect(result).toHaveLength(n)
    expect(result[0]).toEqual(idea())
  })

  it('una misma lección puede respaldar varias ideas', () => {
    expect(parseSuggestions(body(idea(), idea()))).toHaveLength(2)
  })

  it.each([
    ['null', null],
    ['una lista', []],
    ['sin suggestions', {}],
    ['suggestions no es una lista', { suggestions: {} }],
    ['cero ideas', body()],
    ['cuatro ideas', body(idea(), idea(), idea(), idea())],
    ['una idea que no es un objeto', body('texto')],
    ['una idea sin título', body(idea({ title: undefined }))],
    ['un título vacío', body(idea({ title: '  ' }))],
    ['sin descripción', body(idea({ description: undefined }))],
    ['sin resultado esperado', body(idea({ expectedOutcome: '' }))],
    ['sin lecciones', body(idea({ lessons: undefined }))],
    ['lecciones vacías', body(idea({ lessons: [] }))],
    [
      'una lección sin id',
      body(idea({ lessons: [{ title: 'x', blockTitle: 'y' }] })),
    ],
    [
      'una lección sin bloque',
      body(idea({ lessons: [{ id: 'l1', title: 'x' }] })),
    ],
    [
      'una buena y una mala: se rechaza todo',
      body(idea(), idea({ lessons: [] })),
    ],
  ])('rechaza %s como invalid, sin ideas parciales', (_name, data) => {
    expect(() => parseSuggestions(data)).toThrow(ApiError)
    try {
      parseSuggestions(data)
    } catch (error) {
      expect((error as ApiError).kind).toBe('invalid')
    }
  })
})

describe('requestSuggestions', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.stubEnv('VITE_API_TIMEOUT_MS', '')
    vi.stubEnv('VITE_AI_TIMEOUT_MS', '')
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  const reply = (status: number, data?: unknown) =>
    vi.fn(() =>
      Promise.resolve(
        new Response(data === undefined ? null : JSON.stringify(data), {
          status,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
  const failsWith = async (kind: string, promise: Promise<unknown>) => {
    const error = await promise.then(
      () => undefined,
      (e: unknown) => e,
    )
    expect(error).toBeInstanceOf(SuggestionsError)
    expect((error as SuggestionsError).kind).toBe(kind)
    return error as SuggestionsError
  }

  it('envía POST /formations/{id}/suggestions sin cuerpo', async () => {
    const fetchMock = reply(200, body(idea()))
    vi.stubGlobal('fetch', fetchMock)
    await expect(requestSuggestions('f 1')).resolves.toEqual([idea()])
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe('http://api.test/formations/f%201/suggestions')
    expect(init.method).toBe('POST')
    expect(init.body).toBeUndefined()
  })

  it.each([
    [422, { reason: 'NO_COMPLETED_LESSONS' }, 'noCompletedLessons'],
    [422, { reason: 'CONTENT_TOO_LARGE' }, 'tooLarge'],
    [422, { reason: 'otra' }, 'failed'],
    [422, undefined, 'failed'],
    [409, {}, 'busy'],
    [409, { reason: 'GENERATION_IN_PROGRESS' }, 'busy'],
    [409, { reason: 'CONTENT_CHANGED' }, 'changed'],
    [409, { reason: 'otra' }, 'busy'],
    [503, {}, 'unavailable'],
    [502, {}, 'failed'],
    [500, {}, 'failed'],
    [404, {}, 'failed'],
    [400, {}, 'failed'],
  ])('un %i con %j es «%s»', async (status, data, kind) => {
    vi.stubGlobal('fetch', reply(status, data))
    await failsWith(kind, requestSuggestions('f1'))
  })

  it('un 429 lleva el tiempo restante', async () => {
    vi.stubGlobal('fetch', reply(429, { retryAfterSeconds: 1800 }))
    const error = await failsWith('limit', requestSuggestions('f1'))
    expect(error.retryAfterSeconds).toBe(1800)
  })

  it.each([undefined, 0, -1, 1.5, '30', null])(
    'un 429 con un tiempo restante inválido (%j) no lo inventa',
    async (value) => {
      vi.stubGlobal('fetch', reply(429, { retryAfterSeconds: value }))
      const error = await failsWith('limit', requestSuggestions('f1'))
      expect(error.retryAfterSeconds).toBeUndefined()
    },
  )

  it('un 200 con estructura incorrecta o ilegible es un fallo, no ideas', async () => {
    vi.stubGlobal('fetch', reply(200, body(idea({ lessons: [] }))))
    await failsWith('failed', requestSuggestions('f1'))
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('no json', { status: 200 }))),
    )
    await failsWith('failed', requestSuggestions('f1'))
  })

  it('la red caída es un fallo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    )
    await failsWith('failed', requestSuggestions('f1'))
  })

  it('sin VITE_API_URL no envía nada y es un fallo', async () => {
    vi.stubEnv('VITE_API_URL', '')
    const fetchMock = reply(200, body(idea()))
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await failsWith('failed', requestSuggestions('f1'))
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('relanza la cancelación del llamador', async () => {
    const controller = new AbortController()
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('abort', 'AbortError')),
            )
          }),
      ),
    )
    const pending = requestSuggestions('f1', controller.signal)
    controller.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  })

  describe('tiempo de espera propio', () => {
    const hang = () =>
      vi.stubGlobal(
        'fetch',
        vi.fn(
          (_url: string, init: RequestInit) =>
            new Promise((_resolve, reject) => {
              init.signal?.addEventListener('abort', () =>
                reject(new DOMException('abort', 'AbortError')),
              )
            }),
        ),
      )

    it('por defecto son 315 s, distintos de los 15 s del resto', () => {
      expect(DEFAULT_AI_TIMEOUT_MS).toBe(315_000)
      expect(getAiTimeoutMs()).toBe(315_000)
      expect(getTimeoutMs()).toBe(DEFAULT_TIMEOUT_MS)
      expect(DEFAULT_TIMEOUT_MS).toBe(15_000)
    })

    it('sigue esperando pasados los 15 s y los 100 s y se rinde a los 315 s', async () => {
      vi.useFakeTimers()
      hang()
      let settled = false
      const pending = requestSuggestions('f1').then(
        () => (settled = true),
        () => (settled = true),
      )
      await vi.advanceTimersByTimeAsync(314_999)
      expect(settled).toBe(false)
      await vi.advanceTimersByTimeAsync(1)
      await pending
      expect(settled).toBe(true)
    })

    it('agotarla es un fallo con reintento', async () => {
      vi.useFakeTimers()
      hang()
      const result = failsWith('failed', requestSuggestions('f1'))
      await vi.advanceTimersByTimeAsync(315_000)
      await result
    })

    it('se configura con VITE_AI_TIMEOUT_MS sin tocar el otro', () => {
      vi.stubEnv('VITE_AI_TIMEOUT_MS', '2500')
      expect(getAiTimeoutMs()).toBe(2500)
      expect(getTimeoutMs()).toBe(15_000)
    })

    it.each(['', '0', '-1', 'abc', '1.5', '2147483648'])(
      'un valor inválido (%j) usa los 315 s',
      (value) => {
        vi.stubEnv('VITE_AI_TIMEOUT_MS', value)
        expect(getAiTimeoutMs()).toBe(315_000)
      },
    )
  })
})

describe('getSuggestionsLimit', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })
  const reply = (status: number, data?: unknown) =>
    vi.fn(() =>
      Promise.resolve(
        new Response(data === undefined ? null : JSON.stringify(data), {
          status,
        }),
      ),
    )

  it('pide GET /suggestions/limit y devuelve solo el máximo y la ventana', async () => {
    const fetchMock = reply(200, {
      maxRequests: 10,
      windowSeconds: 3600,
      remaining: 4,
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(getSuggestionsLimit()).resolves.toEqual({
      maxRequests: 10,
      windowSeconds: 3600,
    })
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe('http://api.test/suggestions/limit')
    expect(init.method).toBe('GET')
  })

  it.each([
    ['un 500', reply(500, {})],
    ['un 404', reply(404, {})],
    ['sin cuerpo', reply(200)],
    ['sin ventana', reply(200, { maxRequests: 10 })],
    ['máximo cero', reply(200, { maxRequests: 0, windowSeconds: 60 })],
    ['máximo negativo', reply(200, { maxRequests: -1, windowSeconds: 60 })],
    ['máximo decimal', reply(200, { maxRequests: 1.5, windowSeconds: 60 })],
    ['máximo como texto', reply(200, { maxRequests: '10', windowSeconds: 60 })],
    ['la red caída', vi.fn(() => Promise.reject(new TypeError('x')))],
  ])('%s: devuelve null', async (_name, fetchMock) => {
    vi.stubGlobal('fetch', fetchMock)
    await expect(getSuggestionsLimit()).resolves.toBeNull()
  })
})
