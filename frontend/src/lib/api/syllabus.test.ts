import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from './api-error'
import {
  createBlock,
  createLesson,
  deleteBlock,
  deleteLesson,
  getFormationDetail,
  moveBlock,
  moveLesson,
  parseFormationDetail,
  setLessonCompleted,
  updateBlock,
  updateLesson,
} from './syllabus'

const lesson = {
  id: 'l1',
  title: 'Introducción',
  description: null,
  completed: false,
}
const block = { id: 'b1', title: 'Módulo 1', lessons: [lesson] }
const progress = { totalLessons: 1, completedLessons: 0, percentage: 0 }
const nextLesson = {
  id: 'l1',
  title: 'Introducción',
  blockId: 'b1',
  blockTitle: 'Módulo 1',
}
const detail = {
  id: 'f1',
  name: 'AI4Devs',
  type: 'COURSE',
  url: null,
  createdAt: '2026-11-30T10:00:00.000Z',
  progress,
  nextLesson,
  blocks: [block],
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

const failure = async (promise: Promise<unknown>): Promise<ApiError> => {
  const error: unknown = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  )
  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

describe('getFormationDetail', () => {
  it('pide la formación por su identificador con GET, sin cuerpo ni Content-Type', async () => {
    fetchMock.mockResolvedValue(json(200, detail))

    await getFormationDetail('f1')

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('http://api.test/formations/f1')
    expect(init.method).toBe('GET')
    expect(init.body).toBeUndefined()
    expect(init.headers).toBeUndefined()
  })

  it('codifica el identificador en la ruta', async () => {
    fetchMock.mockResolvedValue(json(200, detail))

    await getFormationDetail('a/b?c#d')

    expect(fetchMock.mock.calls[0][0]).toBe(
      'http://api.test/formations/a%2Fb%3Fc%23d',
    )
  })

  it('devuelve el nombre, el avance, la próxima lección y el temario, ignorando los demás campos', async () => {
    fetchMock.mockResolvedValue(json(200, detail))

    await expect(getFormationDetail('f1')).resolves.toEqual({
      id: 'f1',
      name: 'AI4Devs',
      progress,
      nextLesson,
      blocks: [block],
    })
  })

  it('acepta una formación sin lecciones: porcentaje nulo y sin próxima lección', async () => {
    fetchMock.mockResolvedValue(
      json(200, {
        ...detail,
        progress: { totalLessons: 0, completedLessons: 0, percentage: null },
        nextLesson: null,
        blocks: [],
      }),
    )

    await expect(getFormationDetail('f1')).resolves.toMatchObject({
      progress: { totalLessons: 0, completedLessons: 0, percentage: null },
      nextLesson: null,
    })
  })

  it('devuelve el estado completed de cada lección', async () => {
    fetchMock.mockResolvedValue(
      json(200, {
        ...detail,
        blocks: [
          {
            id: 'b1',
            title: 'M',
            lessons: [
              { ...lesson, id: 'a', completed: true },
              { ...lesson, id: 'b', completed: false },
            ],
          },
        ],
      }),
    )

    const result = await getFormationDetail('f1')

    expect(result.blocks[0].lessons.map((l) => l.completed)).toEqual([
      true,
      false,
    ])
  })

  it('conserva el orden de bloques y de lecciones y la descripción', async () => {
    const lessons = [
      {
        id: 'l2',
        title: 'Segunda',
        description: 'Línea 1\nLínea 2',
        completed: true,
      },
      { id: 'l1', title: 'Primera', description: null, completed: false },
    ]
    fetchMock.mockResolvedValue(
      json(200, {
        ...detail,
        blocks: [
          { id: 'b2', title: 'Segundo', lessons },
          { id: 'b1', title: 'Primero', lessons: [] },
        ],
      }),
    )

    const result = await getFormationDetail('f1')

    expect(result.blocks.map((b) => b.title)).toEqual(['Segundo', 'Primero'])
    expect(result.blocks[0].lessons).toEqual(lessons)
  })

  it('acepta un temario vacío', async () => {
    fetchMock.mockResolvedValue(json(200, { ...detail, blocks: [] }))

    await expect(getFormationDetail('f1')).resolves.toMatchObject({
      blocks: [],
    })
  })

  it('un 404 es un rechazo con su estado', async () => {
    fetchMock.mockResolvedValue(
      json(404, { statusCode: 404, message: 'Formation not found' }),
    )

    const error = await failure(getFormationDetail('f1'))

    expect(error.kind).toBe('rejected')
    expect(error.status).toBe(404)
  })

  it.each([500, 502, 503])('un %i es un resultado incierto', async (status) => {
    fetchMock.mockResolvedValue(json(status, {}))

    expect((await failure(getFormationDetail('f1'))).kind).toBe('uncertain')
  })

  it('otro 4xx es un rechazo', async () => {
    fetchMock.mockResolvedValue(json(400, {}))

    const error = await failure(getFormationDetail('f1'))

    expect(error.kind).toBe('rejected')
    expect(error.status).toBe(400)
  })

  it.each([
    ['no es un objeto', []],
    ['es null', null],
    ['es un texto', 'x'],
    ['no tiene id', { name: 'a', blocks: [] }],
    ['id no es texto', { id: 1, name: 'a', blocks: [] }],
    ['no tiene nombre', { id: 'f1', blocks: [] }],
    ['no tiene blocks', { id: 'f1', name: 'a' }],
    ['blocks no es una lista', { id: 'f1', name: 'a', blocks: {} }],
    ['blocks es null', { id: 'f1', name: 'a', blocks: null }],
    ['un bloque es null', { id: 'f1', name: 'a', blocks: [null] }],
    ['un bloque es un array', { id: 'f1', name: 'a', blocks: [[]] }],
    [
      'un bloque sin id',
      { id: 'f1', name: 'a', blocks: [{ title: 't', lessons: [] }] },
    ],
    [
      'un bloque sin título',
      { id: 'f1', name: 'a', blocks: [{ id: 'b', lessons: [] }] },
    ],
    [
      'un bloque con título numérico',
      { id: 'f1', name: 'a', blocks: [{ id: 'b', title: 1, lessons: [] }] },
    ],
    [
      'un bloque sin lessons',
      { id: 'f1', name: 'a', blocks: [{ id: 'b', title: 't' }] },
    ],
    [
      'lessons no es una lista',
      { id: 'f1', name: 'a', blocks: [{ id: 'b', title: 't', lessons: 'x' }] },
    ],
    [
      'una lección es null',
      {
        id: 'f1',
        name: 'a',
        blocks: [{ id: 'b', title: 't', lessons: [null] }],
      },
    ],
    [
      'una lección sin id',
      {
        id: 'f1',
        name: 'a',
        blocks: [
          { id: 'b', title: 't', lessons: [{ title: 'x', description: null }] },
        ],
      },
    ],
    [
      'una lección sin título',
      {
        id: 'f1',
        name: 'a',
        blocks: [
          { id: 'b', title: 't', lessons: [{ id: 'l', description: null }] },
        ],
      },
    ],
    [
      'una lección sin description',
      {
        id: 'f1',
        name: 'a',
        blocks: [{ id: 'b', title: 't', lessons: [{ id: 'l', title: 'x' }] }],
      },
    ],
    [
      'una descripción numérica',
      {
        id: 'f1',
        name: 'a',
        blocks: [
          {
            id: 'b',
            title: 't',
            lessons: [{ id: 'l', title: 'x', description: 5 }],
          },
        ],
      },
    ],
    [
      'una lección sin completed',
      {
        id: 'f1',
        name: 'a',
        blocks: [
          {
            id: 'b',
            title: 't',
            lessons: [{ id: 'l', title: 'x', description: null }],
          },
        ],
      },
    ],
    [
      'completed en texto',
      {
        id: 'f1',
        name: 'a',
        blocks: [
          {
            id: 'b',
            title: 't',
            lessons: [
              { id: 'l', title: 'x', description: null, completed: 'true' },
            ],
          },
        ],
      },
    ],
    [
      'completed numérico',
      {
        id: 'f1',
        name: 'a',
        blocks: [
          {
            id: 'b',
            title: 't',
            lessons: [{ id: 'l', title: 'x', description: null, completed: 1 }],
          },
        ],
      },
    ],
    ['sin progress', { ...detail, progress: undefined }],
    ['progress null', { ...detail, progress: null }],
    [
      'progress sin percentage',
      { ...detail, progress: { totalLessons: 1, completedLessons: 0 } },
    ],
    [
      'percentage fuera de 0 a 100',
      {
        ...detail,
        progress: { totalLessons: 1, completedLessons: 1, percentage: 101 },
      },
    ],
    [
      'percentage no entero',
      {
        ...detail,
        progress: { totalLessons: 3, completedLessons: 1, percentage: 33.3 },
      },
    ],
    [
      'recuento negativo',
      {
        ...detail,
        progress: { totalLessons: -1, completedLessons: 0, percentage: null },
      },
    ],
    [
      'recuento no entero',
      {
        ...detail,
        progress: { totalLessons: 1, completedLessons: 0.5, percentage: 0 },
      },
    ],
    [
      'más completadas que el total',
      {
        ...detail,
        progress: { totalLessons: 1, completedLessons: 2, percentage: 100 },
      },
    ],
    [
      'porcentaje incompatible con el cálculo (1 de 3 como 34)',
      {
        ...detail,
        progress: { totalLessons: 3, completedLessons: 1, percentage: 34 },
      },
    ],
    [
      'porcentaje con total cero',
      {
        ...detail,
        progress: { totalLessons: 0, completedLessons: 0, percentage: 0 },
        nextLesson: null,
      },
    ],
    [
      'próxima lección con todas completadas',
      {
        ...detail,
        progress: { totalLessons: 1, completedLessons: 1, percentage: 100 },
      },
    ],
    [
      'próxima lección sin lecciones',
      {
        ...detail,
        progress: { totalLessons: 0, completedLessons: 0, percentage: null },
        blocks: [],
      },
    ],
    ['sin nextLesson', { ...detail, nextLesson: undefined }],
    ['nextLesson texto', { ...detail, nextLesson: 'Introducción' }],
    [
      'nextLesson sin blockId',
      { ...detail, nextLesson: { id: 'l', title: 't', blockTitle: 'B' } },
    ],
  ])('una respuesta incompatible (%s) es invalid', async (_case, body) => {
    // Los casos que describen un solo defecto parten de un detalle con avance
    // válido, para que lo único incorrecto sea lo que se nombra.
    const isObject = typeof body === 'object' && body !== null
    const payload =
      isObject && !Array.isArray(body)
        ? { progress, nextLesson, ...body }
        : body
    fetchMock.mockResolvedValue(json(200, payload))

    expect((await failure(getFormationDetail('f1'))).kind).toBe('invalid')
  })

  it('un solo elemento incompatible invalida todo el detalle', () => {
    expect(() =>
      parseFormationDetail({
        id: 'f1',
        name: 'a',
        progress,
        nextLesson,
        blocks: [block, { id: 'b2', title: 'x', lessons: [{ id: 3 }] }],
      }),
    ).toThrow(ApiError)
  })

  it('una respuesta que no es JSON es invalid', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }))

    expect((await failure(getFormationDetail('f1'))).kind).toBe('invalid')
  })

  it('un fallo de red es un resultado incierto, sin reintentos', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    expect((await failure(getFormationDetail('f1'))).kind).toBe('uncertain')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('el tiempo límite es un resultado incierto y no se reintenta', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(hangingFetch())

    const result = failure(getFormationDetail('f1'))
    await vi.advanceTimersByTimeAsync(15_000)

    expect((await result).kind).toBe('uncertain')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('usa el límite configurado', async () => {
    vi.useFakeTimers()
    vi.stubEnv('VITE_API_TIMEOUT_MS', '2000')
    fetchMock.mockImplementation(hangingFetch())

    const result = failure(getFormationDetail('f1'))
    await vi.advanceTimersByTimeAsync(1999)
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1)

    expect((await result).kind).toBe('uncertain')
  })

  it('relanza la cancelación del llamador sin convertirla en ApiError', async () => {
    fetchMock.mockImplementation(hangingFetch())
    const controller = new AbortController()

    const result = getFormationDetail('f1', controller.signal)
    controller.abort()

    await expect(result).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('sin VITE_API_URL no envía ninguna petición', async () => {
    vi.stubEnv('VITE_API_URL', '')
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect((await failure(getFormationDetail('f1'))).kind).toBe('config')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

// Las ocho operaciones de escritura, con su método, ruta, cuerpo y éxito.
const operations = [
  {
    name: 'createBlock',
    call: () => createBlock('f1', 'Módulo 1'),
    method: 'POST',
    path: '/formations/f1/blocks',
    body: { title: 'Módulo 1' },
    success: 201,
  },
  {
    name: 'updateBlock',
    call: () => updateBlock('b1', 'Nuevo'),
    method: 'PATCH',
    path: '/blocks/b1',
    body: { title: 'Nuevo' },
    success: 200,
  },
  {
    name: 'deleteBlock',
    call: () => deleteBlock('b1'),
    method: 'DELETE',
    path: '/blocks/b1',
    body: undefined,
    success: 204,
  },
  {
    name: 'moveBlock',
    call: () => moveBlock('b1', 'UP'),
    method: 'POST',
    path: '/blocks/b1/move',
    body: { direction: 'UP' },
    success: 204,
  },
  {
    name: 'createLesson',
    call: () => createLesson('b1', { title: 'L1', description: 'Detalle' }),
    method: 'POST',
    path: '/blocks/b1/lessons',
    body: { title: 'L1', description: 'Detalle' },
    success: 201,
  },
  {
    name: 'updateLesson',
    call: () => updateLesson('l1', { title: 'L1', description: null }),
    method: 'PATCH',
    path: '/lessons/l1',
    body: { title: 'L1', description: null },
    success: 200,
  },
  {
    name: 'deleteLesson',
    call: () => deleteLesson('l1'),
    method: 'DELETE',
    path: '/lessons/l1',
    body: undefined,
    success: 204,
  },
  {
    name: 'moveLesson',
    call: () => moveLesson('l1', 'DOWN'),
    method: 'POST',
    path: '/lessons/l1/move',
    body: { direction: 'DOWN' },
    success: 204,
  },
  {
    name: 'setLessonCompleted (marcar)',
    call: () => setLessonCompleted('l1', true),
    method: 'PUT',
    path: '/lessons/l1/completion',
    body: { completed: true },
    success: 200,
  },
  {
    name: 'setLessonCompleted (desmarcar)',
    call: () => setLessonCompleted('l1', false),
    method: 'PUT',
    path: '/lessons/l1/completion',
    body: { completed: false },
    success: 200,
  },
]

// 204 no admite cuerpo en `Response`.
const ok = (status: number) =>
  status === 204 ? new Response(null, { status }) : json(status, { id: 'x' })

describe.each(operations)('$name', (operation) => {
  it('envía el método, la ruta y el cuerpo esperados', async () => {
    fetchMock.mockResolvedValue(ok(operation.success))

    await operation.call()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(`http://api.test${operation.path}`)
    expect(init.method).toBe(operation.method)
    if (operation.body === undefined) {
      expect(init.body).toBeUndefined()
      expect(init.headers).toBeUndefined()
    } else {
      expect(JSON.parse(init.body as string)).toEqual(operation.body)
      expect(init.headers).toEqual({ 'Content-Type': 'application/json' })
    }
  })

  it(`resuelve con ${operation.success}, sin devolver el cuerpo`, async () => {
    fetchMock.mockResolvedValue(ok(operation.success))

    await expect(operation.call()).resolves.toBeUndefined()
  })

  it('un 400 es un rechazo con los mensajes de la API, en lista o en texto', async () => {
    fetchMock.mockResolvedValueOnce(
      json(400, {
        statusCode: 400,
        message: ['title should not be empty', 'x'],
      }),
    )
    fetchMock.mockResolvedValueOnce(
      json(400, { statusCode: 400, message: 'bad request' }),
    )

    const list = await failure(operation.call())
    const text = await failure(operation.call())

    expect(list).toMatchObject({
      kind: 'rejected',
      status: 400,
      messages: ['title should not be empty', 'x'],
    })
    expect(text).toMatchObject({ kind: 'rejected', messages: ['bad request'] })
  })

  it.each([404, 409, 413, 415, 422])(
    'un %i es un rechazo con su estado',
    async (status) => {
      fetchMock.mockResolvedValue(json(status, { message: 'x' }))

      expect(await failure(operation.call())).toMatchObject({
        kind: 'rejected',
        status,
      })
    },
  )

  it('un 4xx sin cuerpo JSON es un rechazo sin mensajes', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 404 }))

    expect(await failure(operation.call())).toMatchObject({
      kind: 'rejected',
      messages: [],
    })
  })

  it.each([500, 503])('un %i es un resultado incierto', async (status) => {
    fetchMock.mockResolvedValue(json(status, {}))

    expect(await failure(operation.call())).toMatchObject({
      kind: 'uncertain',
      status,
    })
  })

  it('otro 2xx distinto del esperado es un resultado incierto', async () => {
    const other = operation.success === 200 ? 202 : 200
    fetchMock.mockResolvedValue(json(other, {}))

    expect((await failure(operation.call())).kind).toBe('uncertain')
  })

  it('un fallo de red es incierto y no se reintenta', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    expect((await failure(operation.call())).kind).toBe('uncertain')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('el tiempo límite es incierto y no se reenvía por sí solo', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(hangingFetch())

    const result = failure(operation.call())
    await vi.advanceTimersByTimeAsync(60_000)

    expect((await result).kind).toBe('uncertain')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('sin VITE_API_URL no envía ninguna petición', async () => {
    vi.stubEnv('VITE_API_URL', '')
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect((await failure(operation.call())).kind).toBe('config')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('identificadores en la ruta', () => {
  it('se codifican en todas las operaciones', async () => {
    // El marcado responde 200 con la lección; las demás, 204.
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(ok(url.endsWith('/completion') ? 200 : 204)),
    )
    const id = 'a b/c'
    const encoded = 'a%20b%2Fc'
    const calls = [
      [() => deleteBlock(id), `/blocks/${encoded}`],
      [() => moveBlock(id, 'UP'), `/blocks/${encoded}/move`],
      [() => deleteLesson(id), `/lessons/${encoded}`],
      [() => moveLesson(id, 'UP'), `/lessons/${encoded}/move`],
      [() => setLessonCompleted(id, true), `/lessons/${encoded}/completion`],
    ] as const

    for (const [call, path] of calls) {
      fetchMock.mockClear()
      await call()
      expect(fetchMock.mock.calls[0][0]).toBe(`http://api.test${path}`)
    }
  })
})
