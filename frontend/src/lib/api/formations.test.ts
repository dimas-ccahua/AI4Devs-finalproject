import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from './api-error'
import {
  createFormation,
  listFormations,
  parseFormationList,
} from './formations'

const validItem = {
  id: '3f1c6d0e-0000-4000-8000-000000000001',
  name: 'Curso de React',
  type: 'COURSE',
  category: null,
  institution: 'Nivelia',
  url: 'https://example.com',
  createdAt: '2026-11-30T10:00:00.000Z',
  updatedAt: '2026-11-30T10:00:00.000Z',
  progress: { totalLessons: 4, completedLessons: 1, percentage: 25 },
  nextLesson: {
    id: 'l2',
    title: 'Hooks',
    blockId: 'b1',
    blockTitle: 'Fundamentos',
  },
}

const input = {
  name: 'Curso',
  type: 'COURSE' as const,
  category: null,
  institution: null,
  url: null,
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

// `fetch` que termina con AbortError al cancelarse la señal.
function hangingFetch() {
  return vi.fn(
    (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        )
      }),
  )
}

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubEnv('VITE_API_TIMEOUT_MS', '')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

describe('URL base', () => {
  it.each(['http://api.test', 'http://api.test/', 'http://api.test///'])(
    'usa %s sin barra final',
    async (base) => {
      vi.stubEnv('VITE_API_URL', base)
      fetchMock.mockResolvedValue(json(200, []))
      await listFormations()
      expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/formations')
    },
  )

  it.each(['', '   '])('sin VITE_API_URL (%j) no envía nada', async (value) => {
    vi.stubEnv('VITE_API_URL', value)
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await failure(listFormations())).kind).toBe('config')
    expect((await failure(createFormation(input))).kind).toBe('config')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(consoleError).toHaveBeenCalled()
  })
})

describe('listFormations', () => {
  it('pide GET /formations y devuelve los campos de la interfaz', async () => {
    fetchMock.mockResolvedValue(json(200, [validItem]))
    const result = await listFormations()
    expect(fetchMock.mock.calls[0][1].method).toBe('GET')
    expect(fetchMock.mock.calls[0][1].body).toBeUndefined()
    expect(result).toEqual([
      {
        id: validItem.id,
        name: 'Curso de React',
        type: 'COURSE',
        category: null,
        institution: 'Nivelia',
        url: 'https://example.com',
        progress: { totalLessons: 4, completedLessons: 1, percentage: 25 },
        nextLesson: {
          id: 'l2',
          title: 'Hooks',
          blockId: 'b1',
          blockTitle: 'Fundamentos',
        },
      },
    ])
  })

  it('devuelve el avance sin lecciones y sin próxima lección', async () => {
    const empty = {
      ...validItem,
      progress: { totalLessons: 0, completedLessons: 0, percentage: null },
      nextLesson: null,
    }
    fetchMock.mockResolvedValue(json(200, [empty]))

    expect(await listFormations()).toMatchObject([
      {
        progress: { totalLessons: 0, completedLessons: 0, percentage: null },
        nextLesson: null,
      },
    ])
  })

  it('devuelve una lista vacía', async () => {
    fetchMock.mockResolvedValue(json(200, []))
    expect(await listFormations()).toEqual([])
  })

  it.each([
    ['null', null],
    ['un objeto', {}],
    ['un texto', 'x'],
  ])('rechaza una respuesta que es %s', async (_name, body) => {
    fetchMock.mockResolvedValue(json(200, body))
    expect((await failure(listFormations())).kind).toBe('invalid')
  })

  it('rechaza un cuerpo que no es JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }))
    expect((await failure(listFormations())).kind).toBe('invalid')
  })

  it.each([
    ['rejected', 404],
    ['uncertain', 500],
  ] as const)('estado %i → %s', async (kind, status) => {
    fetchMock.mockResolvedValue(json(status, { message: 'x' }))
    const error = await failure(listFormations())
    expect(error.kind).toBe(kind)
    expect(error.status).toBe(status)
  })

  it('un fallo de red es incierto', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    expect((await failure(listFormations())).kind).toBe('uncertain')
  })

  it('relanza la cancelación del llamador sin convertirla en ApiError', async () => {
    fetchMock.mockImplementation(hangingFetch())
    const controller = new AbortController()
    const promise = listFormations(controller.signal)
    controller.abort()
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('no envía si la señal ya estaba cancelada', async () => {
    fetchMock.mockImplementation(hangingFetch())
    const controller = new AbortController()
    controller.abort()
    await expect(listFormations(controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    })
  })
})

describe('estructura del listado', () => {
  const bad: [string, unknown][] = [
    ['elemento null', null],
    ['elemento array', []],
    ['elemento texto', 'x'],
    ['sin id', { ...validItem, id: undefined }],
    ['id numérico', { ...validItem, id: 1 }],
    ['sin name', { ...validItem, name: undefined }],
    ['name null', { ...validItem, name: null }],
    ['sin type', { ...validItem, type: undefined }],
    ['type desconocido', { ...validItem, type: 'BOOTCAMP' }],
    ['type en minúsculas', { ...validItem, type: 'course' }],
    ['category ausente', { ...validItem, category: undefined }],
    ['institution numérica', { ...validItem, institution: 3 }],
    ['url ausente', { ...validItem, url: undefined }],
    ['url objeto', { ...validItem, url: {} }],
    ['sin progress', { ...validItem, progress: undefined }],
    ['progress null', { ...validItem, progress: null }],
    ['progress array', { ...validItem, progress: [] }],
    ['progress texto', { ...validItem, progress: '25 %' }],
    [
      'sin totalLessons',
      { ...validItem, progress: { completedLessons: 0, percentage: null } },
    ],
    [
      'totalLessons negativo',
      {
        ...validItem,
        progress: { totalLessons: -1, completedLessons: 0, percentage: 0 },
      },
    ],
    [
      'totalLessons no entero',
      {
        ...validItem,
        progress: { totalLessons: 2.5, completedLessons: 0, percentage: 0 },
      },
    ],
    [
      'completedLessons en texto',
      {
        ...validItem,
        progress: { totalLessons: 2, completedLessons: '1', percentage: 50 },
      },
    ],
    [
      'percentage ausente',
      { ...validItem, progress: { totalLessons: 2, completedLessons: 1 } },
    ],
    [
      'percentage mayor que 100',
      {
        ...validItem,
        progress: { totalLessons: 2, completedLessons: 1, percentage: 101 },
      },
    ],
    [
      'percentage negativo',
      {
        ...validItem,
        progress: { totalLessons: 2, completedLessons: 1, percentage: -1 },
      },
    ],
    [
      'percentage no entero',
      {
        ...validItem,
        progress: { totalLessons: 3, completedLessons: 1, percentage: 33.3 },
      },
    ],
    [
      'percentage en texto',
      {
        ...validItem,
        progress: { totalLessons: 2, completedLessons: 1, percentage: '50' },
      },
    ],
    [
      'más completadas que el total',
      {
        ...validItem,
        progress: { totalLessons: 2, completedLessons: 3, percentage: 100 },
      },
    ],
    [
      'porcentaje incompatible con el cálculo (1 de 4 como 30)',
      {
        ...validItem,
        progress: { totalLessons: 4, completedLessons: 1, percentage: 30 },
      },
    ],
    [
      'porcentaje nulo con lecciones',
      {
        ...validItem,
        progress: { totalLessons: 4, completedLessons: 1, percentage: null },
      },
    ],
    [
      'porcentaje con total cero',
      {
        ...validItem,
        progress: { totalLessons: 0, completedLessons: 0, percentage: 0 },
        nextLesson: null,
      },
    ],
    [
      'próxima lección con todas completadas',
      {
        ...validItem,
        progress: { totalLessons: 2, completedLessons: 2, percentage: 100 },
      },
    ],
    [
      'próxima lección sin lecciones',
      {
        ...validItem,
        progress: { totalLessons: 0, completedLessons: 0, percentage: null },
      },
    ],
    ['sin nextLesson', { ...validItem, nextLesson: undefined }],
    ['nextLesson texto', { ...validItem, nextLesson: 'Hooks' }],
    ['nextLesson array', { ...validItem, nextLesson: [] }],
    [
      'nextLesson sin blockTitle',
      { ...validItem, nextLesson: { id: 'l', title: 't', blockId: 'b' } },
    ],
    [
      'nextLesson con id numérico',
      {
        ...validItem,
        nextLesson: { id: 1, title: 't', blockId: 'b', blockTitle: 'B' },
      },
    ],
  ]

  it.each(bad)(
    'un elemento incompatible (%s) invalida todo el listado',
    (_n, item) => {
      expect(() => parseFormationList([validItem, item])).toThrow(ApiError)
      expect(() => parseFormationList([item])).toThrow(
        expect.objectContaining({ kind: 'invalid' }),
      )
    },
  )

  it('admite campos adicionales y opcionales a null', () => {
    const item = {
      ...validItem,
      category: null,
      institution: null,
      url: null,
      extra: 1,
    }
    expect(parseFormationList([item])).toHaveLength(1)
  })

  it('admite los siete tipos', () => {
    const types = [
      'COURSE',
      'SPECIALIZED_PROGRAM',
      'DIPLOMA',
      'MASTERS',
      'DOCTORATE',
      'SELF_STUDY_PATH',
      'OTHER',
    ]
    expect(
      parseFormationList(types.map((type) => ({ ...validItem, type }))),
    ).toHaveLength(7)
  })
})

describe('createFormation', () => {
  it('envía POST con cabecera y cuerpo JSON y acepta 201 sin leer el cuerpo', async () => {
    const response = json(201, validItem)
    const json_ = vi.spyOn(response, 'json')
    fetchMock.mockResolvedValue(response)
    await expect(createFormation(input)).resolves.toBeUndefined()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/formations')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(JSON.parse(init.body)).toEqual(input)
    expect(json_).not.toHaveBeenCalled()
  })

  it('400 con lista de mensajes', async () => {
    fetchMock.mockResolvedValue(
      json(400, {
        statusCode: 400,
        message: ['name should not be empty', 'url must be valid'],
        error: 'Bad Request',
      }),
    )
    const error = await failure(createFormation(input))
    expect(error).toMatchObject({ kind: 'rejected', status: 400 })
    expect(error.messages).toEqual([
      'name should not be empty',
      'url must be valid',
    ])
  })

  it('400 con texto', async () => {
    fetchMock.mockResolvedValue(
      json(400, {
        statusCode: 400,
        message: 'request body must be a JSON object',
      }),
    )
    expect((await failure(createFormation(input))).messages).toEqual([
      'request body must be a JSON object',
    ])
  })

  it('400 con cuerpo que no es JSON: sin mensajes', async () => {
    fetchMock.mockResolvedValue(new Response('boom', { status: 400 }))
    expect(await failure(createFormation(input))).toMatchObject({
      kind: 'rejected',
      messages: [],
    })
  })

  it.each([413, 415, 404])('el estado %i es un rechazo', async (status) => {
    fetchMock.mockResolvedValue(json(status, { message: 'x' }))
    expect(await failure(createFormation(input))).toMatchObject({
      kind: 'rejected',
      status,
    })
  })

  it.each([500, 502, 503, 200, 204, 302])(
    'el estado %i es incierto',
    async (status) => {
      fetchMock.mockResolvedValue(
        new Response(null, { status: status === 204 ? 204 : status }),
      )
      expect(await failure(createFormation(input))).toMatchObject({
        kind: 'uncertain',
        status,
      })
    },
  )

  it('un fallo de red es incierto y no se reintenta', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    expect((await failure(createFormation(input))).kind).toBe('uncertain')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('tiempo límite', () => {
  async function timeoutAfter(ms: number, call: () => Promise<unknown>) {
    vi.useFakeTimers()
    fetchMock.mockImplementation(hangingFetch())
    const promise = failure(call())
    await vi.advanceTimersByTimeAsync(ms - 1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    let settled = false
    void promise.then(() => (settled = true))
    await vi.advanceTimersByTimeAsync(0)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    return promise
  }

  it('por defecto son 15 segundos, en el listado y en el alta', async () => {
    expect((await timeoutAfter(15_000, () => listFormations())).kind).toBe(
      'uncertain',
    )
    fetchMock.mockReset()
    expect(
      (await timeoutAfter(15_000, () => createFormation(input))).kind,
    ).toBe('uncertain')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('usa el límite configurado', async () => {
    vi.stubEnv('VITE_API_TIMEOUT_MS', '2000')
    expect((await timeoutAfter(2000, () => listFormations())).kind).toBe(
      'uncertain',
    )
  })

  it.each(['0', '-5', '1.5', 'abc', '2147483648', '10s'])(
    'con %j usa 15 segundos',
    async (value) => {
      vi.stubEnv('VITE_API_TIMEOUT_MS', value)
      expect((await timeoutAfter(15_000, () => listFormations())).kind).toBe(
        'uncertain',
      )
    },
  )

  it('cubre la lectura del cuerpo del listado', async () => {
    vi.useFakeTimers()
    // Como en un `fetch` real, la cancelación interrumpe también el cuerpo.
    fetchMock.mockImplementation((_url: string, init: RequestInit) => {
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('['))
          init.signal?.addEventListener('abort', () =>
            controller.error(new DOMException('Aborted', 'AbortError')),
          )
        },
      })
      return Promise.resolve(new Response(body, { status: 200 }))
    })
    const promise = failure(listFormations())
    await vi.advanceTimersByTimeAsync(14_999)
    await vi.advanceTimersByTimeAsync(1)
    expect((await promise).kind).toBe('invalid')
  })

  it('no hay reintentos tras el tiempo límite', async () => {
    await timeoutAfter(15_000, () => createFormation(input))
    await vi.advanceTimersByTimeAsync(60_000)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
