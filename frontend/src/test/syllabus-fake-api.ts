// API falsa del temario para las pruebas de Vitest: guarda el estado en
// memoria y responde como el backend real (mismos estados y cuerpos), para que
// las pruebas operen a través de la interfaz y comprueben lo que se ve después.

export interface FakeLesson {
  id: string
  title: string
  description: string | null
}
export interface FakeBlock {
  id: string
  title: string
  lessons: FakeLesson[]
}
export interface FakeFormation {
  id: string
  name: string
  blocks: FakeBlock[]
}
export interface Call {
  method: string
  path: string
  body: unknown
}

type Failure = Response | 'network'

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
const empty = (status: number) => new Response(null, { status })
const notFound = () => json(404, { statusCode: 404, message: 'Not found' })
const conflict = () => json(409, { statusCode: 409, message: 'At the end' })

export const failure = (status: number, message: string | string[] = 'x') =>
  json(status, { statusCode: status, message })

export function createFakeApi(initial: FakeFormation) {
  const model: FakeFormation = structuredClone(initial)
  const calls: Call[] = []
  let sequence = 0
  // Fallos y esperas que se aplican una sola vez a la siguiente petición que
  // coincida.
  const failures: { match: (call: Call) => boolean; result: Failure }[] = []
  const holds: { match: (call: Call) => boolean; gate: Promise<void> }[] = []

  const findBlock = (id: string) => model.blocks.find((b) => b.id === id)
  const findLesson = (id: string) => {
    for (const block of model.blocks) {
      const index = block.lessons.findIndex((l) => l.id === id)
      if (index >= 0) return { block, index }
    }
    return undefined
  }
  const swap = <T>(list: T[], index: number, direction: unknown) => {
    const target = direction === 'UP' ? index - 1 : index + 1
    if (target < 0 || target >= list.length) return false
    ;[list[index], list[target]] = [list[target], list[index]]
    return true
  }

  function handle(call: Call): Response {
    const parts = call.path.split('/').filter(Boolean)
    const body = (call.body ?? {}) as Record<string, unknown>
    const [root, id, sub] = parts

    if (root === 'formations' && id && call.method === 'GET' && !sub) {
      if (id !== model.id) return notFound()
      return json(200, {
        ...model,
        type: 'COURSE',
        category: null,
        institution: null,
        url: null,
        createdAt: '2026-11-30T10:00:00.000Z',
        updatedAt: '2026-11-30T10:00:00.000Z',
      })
    }
    if (root === 'formations' && sub === 'blocks' && call.method === 'POST') {
      if (id !== model.id) return notFound()
      const block = {
        id: `n${++sequence}`,
        title: String(body.title),
        lessons: [],
      }
      model.blocks.push(block)
      return json(201, block)
    }
    if (root === 'blocks') {
      const block = id ? findBlock(id) : undefined
      if (!block) return notFound()
      if (!sub && call.method === 'PATCH') {
        block.title = String(body.title)
        return json(200, block)
      }
      if (!sub && call.method === 'DELETE') {
        model.blocks.splice(model.blocks.indexOf(block), 1)
        return empty(204)
      }
      if (sub === 'move' && call.method === 'POST') {
        return swap(model.blocks, model.blocks.indexOf(block), body.direction)
          ? empty(204)
          : conflict()
      }
      if (sub === 'lessons' && call.method === 'POST') {
        const lesson = {
          id: `n${++sequence}`,
          title: String(body.title),
          description: (body.description as string | null | undefined) ?? null,
        }
        block.lessons.push(lesson)
        return json(201, lesson)
      }
    }
    if (root === 'lessons') {
      const found = id ? findLesson(id) : undefined
      if (!found) return notFound()
      const lesson = found.block.lessons[found.index]
      if (!sub && call.method === 'PATCH') {
        lesson.title = String(body.title)
        if (body.description !== undefined) {
          lesson.description = body.description as string | null
        }
        return json(200, lesson)
      }
      if (!sub && call.method === 'DELETE') {
        found.block.lessons.splice(found.index, 1)
        return empty(204)
      }
      if (sub === 'move' && call.method === 'POST') {
        return swap(found.block.lessons, found.index, body.direction)
          ? empty(204)
          : conflict()
      }
    }
    return json(500, { statusCode: 500, message: 'Fake API: ruta no prevista' })
  }

  async function fetch(url: string, init?: RequestInit): Promise<Response> {
    const path = new URL(url).pathname
    const call: Call = {
      method: init?.method ?? 'GET',
      path,
      body: init?.body ? JSON.parse(init.body as string) : undefined,
    }
    calls.push(call)

    const held = holds.findIndex((hold) => hold.match(call))
    if (held >= 0) {
      const [{ gate }] = holds.splice(held, 1)
      await gate
    }
    const failed = failures.findIndex((entry) => entry.match(call))
    if (failed >= 0) {
      const [{ result }] = failures.splice(failed, 1)
      if (result === 'network') throw new TypeError('Failed to fetch')
      return result
    }
    return handle(call)
  }

  const matcher =
    (method: string, path: RegExp) =>
    (call: Call): boolean =>
      call.method === method && path.test(call.path)

  return {
    fetch,
    model,
    calls,
    // Peticiones que cambian algo.
    writes: () => calls.filter((call) => call.method !== 'GET'),
    gets: () => calls.filter((call) => call.method === 'GET'),
    // La siguiente petición `method path` falla con esta respuesta.
    failNext: (method: string, path: RegExp, result: Failure) =>
      failures.push({ match: matcher(method, path), result }),
    // La siguiente petición `method path` espera hasta llamar a `release`.
    holdNext: (method: string, path: RegExp) => {
      let release = () => {}
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      holds.push({ match: matcher(method, path), gate })
      return release
    },
  }
}

export type FakeApi = ReturnType<typeof createFakeApi>
