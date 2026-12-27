import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { routes } from '@/app/router'
import {
  createFakeApi,
  failure,
  jsonResponse,
  type FakeApi,
  type FakeFormation,
} from '@/test/syllabus-fake-api'

// Sugerencias en el detalle (spec `suggestions-ui`), a través de la interfaz y
// la API falsa. Un bloque con dos lecciones (A completada) y otro con una.
const data = (done: string[] = ['l1']): FakeFormation => ({
  id: 'f1',
  name: 'AI4Devs',
  blocks: [
    {
      id: 'b1',
      title: 'Módulo 1',
      lessons: [
        { id: 'l1', title: 'Lección A', description: null },
        { id: 'l2', title: 'Lección B', description: null },
      ],
    },
    {
      id: 'b2',
      title: 'Módulo 2',
      lessons: [{ id: 'l3', title: 'Lección C', description: null }],
    },
  ].map((block) => ({
    ...block,
    lessons: block.lessons.map((lesson) => ({
      ...lesson,
      completed: done.includes(lesson.id),
    })),
  })),
})

let api: FakeApi
let router: ReturnType<typeof createMemoryRouter>

async function open(model: FakeFormation = data()) {
  api = createFakeApi(model)
  vi.stubGlobal('fetch', api.fetch)
  router = createMemoryRouter(routes, { initialEntries: ['/formations/f1'] })
  render(<RouterProvider router={router} />)
  await screen.findByRole(
    'heading',
    { level: 1, name: 'AI4Devs' },
    { timeout: 5000 },
  )
}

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

const section = () =>
  screen.getByRole('region', { name: 'Sugerencias de proyectos' })
const ask = (name = 'Pedir sugerencias') =>
  fireEvent.click(within(section()).getByRole('button', { name }))
const idea = (
  title: string,
  lessons = [{ id: 'l1', title: 'Lección A', blockTitle: 'Módulo 1' }],
) => ({
  title,
  description: `Descripción de ${title}`,
  expectedOutcome: `Resultado de ${title}`,
  lessons,
})
const ok = (...ideas: unknown[]) => jsonResponse(200, { suggestions: ideas })
const SUGGESTIONS = /\/suggestions$/
const toggle = (title: string) =>
  screen.getByRole('button', { name: `Completada: ${title}` })
const calls = () => api.suggestionCalls()

describe('la sección', () => {
  it('ofrece pedir sugerencias y no muestra ninguna idea ni envía nada', async () => {
    await open()
    expect(
      within(section()).getByRole('button', { name: 'Pedir sugerencias' }),
    ).toBeInTheDocument()
    expect(within(section()).queryByRole('list')).toBeNull()
    expect(screen.queryByText(/Resultado esperado/)).toBeNull()
    expect(calls()).toHaveLength(0)
  })

  it('está solo en el detalle: «Mis formaciones» no muestra sugerencias', async () => {
    await open()
    await router.navigate('/')
    await screen.findByRole('heading', { level: 1, name: /Mis formaciones/ })
    expect(document.body.textContent ?? '').not.toMatch(/sugerenc/i)
    expect(screen.queryByRole('button', { name: /sugerencias/i })).toBeNull()
  })

  it('el control es un botón nativo con nombre accesible, operable con teclado', async () => {
    await open()
    const button = within(section()).getByRole('button', {
      name: 'Pedir sugerencias',
    })
    // Un botón nativo: el navegador lo activa con Intro y con Espacio (la
    // comprobación con el teclado real está en Playwright).
    expect(button.tagName).toBe('BUTTON')
    expect(button).toHaveAttribute('type', 'button')
  })
})

describe('el límite configurado junto al botón', () => {
  const limitText = () =>
    within(section()).queryByText(/Límite: .* de generación/)

  it('informa del límite configurado junto a la acción', async () => {
    await open()
    const text = await within(section()).findByText(
      'Límite: 10 peticiones de generación por hora.',
    )
    const button = within(section()).getByRole('button', {
      name: 'Pedir sugerencias',
    })
    expect(text.parentElement).toBe(button.parentElement)
    expect(api.limitCalls().length > 0).toBe(true)
  })

  it('lo pide sin enviar ninguna petición de generación', async () => {
    await open()
    await within(section()).findByText(/Límite:/)
    expect(calls()).toHaveLength(0)
  })

  it('no añade un contador de peticiones restantes, antes ni después de pedir', async () => {
    await open()
    await within(section()).findByText(/Límite:/)
    const check = () =>
      expect(section().textContent).not.toMatch(
        /restan|quedan|usadas|disponibles?\b.*\d/i,
      )
    check()
    ask()
    await within(section()).findByRole('heading', { name: 'Una calculadora' })
    check()
    expect(limitText()?.textContent).toBe(
      'Límite: 10 peticiones de generación por hora.',
    )
  })

  it('sigue igual tras pedir: es el máximo configurado, no lo que queda', async () => {
    await open()
    await within(section()).findByText(/Límite:/)
    for (let i = 0; i < 3; i++) {
      ask(i === 0 ? 'Pedir sugerencias' : 'Pedir otras ideas')
      await waitFor(() => expect(calls()).toHaveLength(i + 1))
      await within(section()).findByRole('heading', { name: 'Una calculadora' })
    }
    expect(limitText()?.textContent).toBe(
      'Límite: 10 peticiones de generación por hora.',
    )
  })

  it.each([
    ['un 500', failure(500)],
    ['la red caída', 'network' as const],
    [
      'una respuesta sin la forma esperada',
      jsonResponse(200, { maxRequests: '10' }),
    ],
    [
      'un máximo no positivo',
      jsonResponse(200, { maxRequests: 0, windowSeconds: 3600 }),
    ],
  ])(
    'si no se puede obtener (%s) no muestra nada y la acción sigue funcionando',
    async (_name, result) => {
      api = createFakeApi(data())
      api.failNext('GET', /\/suggestions\/limit$/, result)
      vi.stubGlobal('fetch', api.fetch)
      router = createMemoryRouter(routes, {
        initialEntries: ['/formations/f1'],
      })
      render(<RouterProvider router={router} />)
      await screen.findByRole('heading', { level: 1, name: 'AI4Devs' })
      await within(section()).findByRole('button', {
        name: 'Pedir sugerencias',
      })
      await waitFor(() => expect(api.limitCalls().length > 0).toBe(true))
      expect(limitText()).toBeNull()
      ask()
      await within(section()).findByRole('heading', { name: 'Una calculadora' })
    },
  )

  it('no se muestra si no hay botón (sin lecciones completadas)', async () => {
    await open(data([]))
    await waitFor(() => expect(api.limitCalls().length > 0).toBe(true))
    expect(limitText()).toBeNull()
  })

  it('al alcanzarse, el aviso usa retryAfterSeconds de la respuesta, no un valor fijo', async () => {
    await open()
    for (const [seconds, expected] of [
      [45, '45 s'],
      [60, '1 min'],
      [750, '12 min 30 s'],
      [3600, '1 h'],
      [5370, '1 h 29 min'],
    ] as const) {
      api.failNext(
        'POST',
        SUGGESTIONS,
        jsonResponse(429, {
          statusCode: 429,
          message: 'x',
          retryAfterSeconds: seconds,
        }),
      )
      ask(seconds === 45 ? 'Pedir sugerencias' : 'Volver a intentarlo')
      const alert = await within(section()).findByText(
        new RegExp(
          `volver a intentarlo en ${expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.`,
        ),
      )
      expect(alert.closest('[role="alert"]')).not.toBeNull()
    }
  })

  it('al alcanzarse sigue mostrando el límite y no un contador', async () => {
    await open()
    await within(section()).findByText(/Límite:/)
    api.failNext(
      'POST',
      SUGGESTIONS,
      jsonResponse(429, {
        statusCode: 429,
        message: 'x',
        retryAfterSeconds: 120,
      }),
    )
    ask()
    await within(section()).findByRole('alert')
    expect(limitText()?.textContent).toBe(
      'Límite: 10 peticiones de generación por hora.',
    )
    expect(section().textContent).not.toMatch(/restan|quedan/i)
  })
})

describe('con lecciones completadas', () => {
  it('muestra las ideas con sus lecciones, el título del bloque y el aviso de dominio', async () => {
    await open()
    api.failNext(
      'POST',
      SUGGESTIONS,
      ok(
        idea('Una calculadora', [
          { id: 'l1', title: 'Lección A', blockTitle: 'Módulo 1' },
          { id: 'l3', title: 'Lección C', blockTitle: 'Módulo 2' },
        ]),
        idea('Un conversor'),
      ),
    )
    ask()

    await within(section()).findByRole('heading', { name: 'Una calculadora' })
    const items = within(section()).getAllByRole('listitem', {
      name: (_n, el) => el.closest('ol') !== null,
    })
    expect(
      within(section()).getByText('Descripción de Una calculadora'),
    ).toBeInTheDocument()
    expect(
      within(section()).getByText(/Resultado de Una calculadora/),
    ).toBeInTheDocument()
    expect(within(section()).getByText(/Lección C/)).toBeInTheDocument()
    expect(within(section()).getAllByText('Módulo 1').length).toBeGreaterThan(0)
    expect(within(section()).getByText('Módulo 2')).toBeInTheDocument()
    expect(items.length).toBeGreaterThanOrEqual(2)
    expect(section().textContent).toMatch(/no demuestra dominio/)
    expect(calls()).toHaveLength(1)
  })

  it('pedir otras ideas sustituye las anteriores', async () => {
    await open()
    api.failNext('POST', SUGGESTIONS, ok(idea('Primera')))
    ask()
    await within(section()).findByRole('heading', { name: 'Primera' })

    api.failNext('POST', SUGGESTIONS, ok(idea('Segunda')))
    ask('Pedir otras ideas')
    await within(section()).findByRole('heading', { name: 'Segunda' })
    expect(
      within(section()).queryByRole('heading', { name: 'Primera' }),
    ).toBeNull()
    expect(calls()).toHaveLength(2)
  })

  it('no guarda nada: ni en el navegador ni al volver al detalle', async () => {
    await open()
    ask()
    await within(section()).findByRole('heading', { name: 'Una calculadora' })
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)

    await router.navigate('/')
    await screen.findByRole('heading', { level: 1, name: /Mis formaciones/ })
    await router.navigate('/formations/f1')
    await screen.findByRole('heading', { level: 1, name: 'AI4Devs' })
    expect(
      within(section()).queryByRole('heading', { name: 'Una calculadora' }),
    ).toBeNull()
    expect(
      within(section()).getByRole('button', { name: 'Pedir sugerencias' }),
    ).toBeInTheDocument()
  })
})

describe('sin lecciones completadas', () => {
  it('sin temario explica qué falta y no envía nada', async () => {
    await open({ id: 'f1', name: 'AI4Devs', blocks: [] })
    expect(section().textContent).toMatch(/añade bloques y lecciones/)
    expect(section().textContent).toMatch(/marca al menos una lección/)
    expect(within(section()).queryByRole('button')).toBeNull()
    expect(calls()).toHaveLength(0)
  })

  it('con lecciones y ninguna completada explica que falta marcar una', async () => {
    await open(data([]))
    expect(section().textContent).toMatch(
      /marca al menos una lección como completada/,
    )
    expect(section().textContent).not.toMatch(/añade bloques/)
    expect(within(section()).queryByRole('button')).toBeNull()
    expect(calls()).toHaveLength(0)
  })

  it('al marcar la primera lección aparece la acción', async () => {
    await open(data([]))
    fireEvent.click(toggle('Lección A'))
    await within(section()).findByRole('button', { name: 'Pedir sugerencias' })
  })

  it('una respuesta 422 sin lecciones completadas muestra la misma explicación', async () => {
    await open()
    api.failNext(
      'POST',
      SUGGESTIONS,
      jsonResponse(422, {
        statusCode: 422,
        message: 'x',
        reason: 'NO_COMPLETED_LESSONS',
      }),
    )
    ask()
    await waitFor(() =>
      expect(section().textContent).toMatch(/marca al menos una lección/),
    )
    expect(within(section()).queryByRole('list')).toBeNull()
  })
})

describe('carga y una sola petición a la vez', () => {
  it('muestra el estado de carga, deja la acción aria-disabled e ignora una segunda activación', async () => {
    await open()
    const release = api.holdNext('POST', SUGGESTIONS)
    ask()

    const status = await within(section()).findByRole('status')
    expect(status.textContent).toMatch(/Generando ideas/)
    const button = within(section()).getByRole('button')
    expect(button).toHaveAttribute('aria-disabled', 'true')
    // El nombre de la acción no cambia mientras se genera.
    expect(button).toHaveAccessibleName('Pedir sugerencias')
    fireEvent.click(button)
    fireEvent.click(button)
    expect(calls()).toHaveLength(1)

    release()
    await within(section()).findByRole('heading', { name: 'Una calculadora' })
    expect(within(section()).queryByRole('status')).toBeNull()
    expect(calls()).toHaveLength(1)
  })

  it('al salir del detalle con una generación en curso no falla ni muestra nada después', async () => {
    await open()
    const release = api.holdNext('POST', SUGGESTIONS)
    ask()
    await within(section()).findByRole('status')
    await router.navigate('/')
    await screen.findByRole('heading', { level: 1, name: /Mis formaciones/ })
    release()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(document.body.textContent ?? '').not.toMatch(/Una calculadora/)
  })
})

describe('errores', () => {
  const failures: [string, Parameters<FakeApi['failNext']>[2]][] = [
    ['un 502', failure(502)],
    ['un 500', failure(500)],
    ['la red caída', 'network'],
    ['un 200 con una idea sin lecciones', ok(idea('x', []))],
    [
      'un 200 con más de tres ideas',
      ok(idea('1'), idea('2'), idea('3'), idea('4')),
    ],
    ['un 200 sin ideas', ok()],
    ['un 200 ilegible', new Response('no json', { status: 200 })],
  ]

  it.each(failures)(
    '%s: error con reintento, sin ideas',
    async (_name, result) => {
      await open()
      api.failNext('POST', SUGGESTIONS, result)
      ask()

      const alert = await within(section()).findByRole('alert')
      expect(alert.textContent).toMatch(/No se pudieron generar las ideas/)
      expect(within(section()).queryByRole('list')).toBeNull()
      expect(within(section()).queryByRole('heading', { level: 3 })).toBeNull()
      expect(
        within(section()).getByRole('button', { name: 'Volver a intentarlo' }),
      ).toBeInTheDocument()
    },
  )

  it('no reintenta por su cuenta y cada reintento manual envía una sola petición', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    await open()
    api.failNext('POST', SUGGESTIONS, failure(502))
    ask()
    await within(section()).findByRole('alert')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(calls()).toHaveLength(1)

    ask('Volver a intentarlo')
    await within(section()).findByRole('heading', { name: 'Una calculadora' })
    expect(calls()).toHaveLength(2)
  })

  it('un fallo no cambia el temario ni el avance', async () => {
    await open()
    // Todo lo que se ve fuera de la sección de sugerencias.
    const outside = () => {
      const clone = document
        .querySelector('main')!
        .cloneNode(true) as HTMLElement
      clone
        .querySelector('section[aria-labelledby="suggestions-heading"]')!
        .remove()
      return clone.textContent
    }
    const before = outside()
    api.failNext('POST', SUGGESTIONS, failure(502))
    ask()
    await within(section()).findByRole('alert')
    expect(outside()).toBe(before)
    expect(api.writes()).toHaveLength(0)
  })

  it('el aviso de la IA no disponible da los pasos y el resto de Nivelia sigue funcionando', async () => {
    await open()
    api.failNext('POST', SUGGESTIONS, failure(503))
    ask()

    const alert = await within(section()).findByRole('alert')
    expect(alert.textContent).toMatch(/no están disponibles/)
    expect(alert.querySelector('code')?.textContent).toBe('make ai-setup')
    expect(alert.textContent).toMatch(/make start/)
    expect(within(section()).queryByRole('list')).toBeNull()

    fireEvent.click(toggle('Lección B'))
    await waitFor(() =>
      expect(toggle('Lección B')).toHaveAttribute('aria-pressed', 'true'),
    )
  })

  it('el límite superado habla de peticiones, con el tiempo restante', async () => {
    await open()
    api.failNext(
      'POST',
      SUGGESTIONS,
      jsonResponse(429, {
        statusCode: 429,
        message: 'x',
        retryAfterSeconds: 1800,
      }),
    )
    ask()
    const alert = await within(section()).findByRole('alert')
    expect(alert.textContent).toMatch(/límite de peticiones de generación/)
    expect(alert.textContent).toMatch(/volver a intentarlo en 30 min\./)
    expect(alert.textContent).not.toMatch(/ideas/)
  })

  it('el límite sin tiempo restante no inventa uno', async () => {
    await open()
    api.failNext(
      'POST',
      SUGGESTIONS,
      jsonResponse(429, { statusCode: 429, message: 'x' }),
    )
    ask()
    const alert = await within(section()).findByRole('alert')
    expect(alert.textContent).toMatch(/más tarde/)
    expect(alert.textContent).not.toMatch(/\d+ min/)
  })

  it('muestra los segundos cuando falta menos de un minuto', async () => {
    await open()
    api.failNext(
      'POST',
      SUGGESTIONS,
      jsonResponse(429, {
        statusCode: 429,
        message: 'x',
        retryAfterSeconds: 10,
      }),
    )
    ask()
    expect((await within(section()).findByRole('alert')).textContent).toMatch(
      /en 10 s\./,
    )
  })

  it('una generación en curso se explica y se puede volver a intentar', async () => {
    await open()
    api.failNext(
      'POST',
      SUGGESTIONS,
      jsonResponse(409, { statusCode: 409, message: 'x' }),
    )
    ask()
    const alert = await within(section()).findByRole('alert')
    expect(alert.textContent).toMatch(/Ya hay una generación en curso/)
    ask('Volver a intentarlo')
    await within(section()).findByRole('heading', { name: 'Una calculadora' })
  })

  it('si el backend descartó la respuesta porque las lecciones citadas cambiaron, avisa y se puede pedir de nuevo', async () => {
    await open()
    api.failNext(
      'POST',
      SUGGESTIONS,
      jsonResponse(409, {
        statusCode: 409,
        message: 'x',
        reason: 'CONTENT_CHANGED',
      }),
    )
    ask()
    await waitFor(() =>
      expect(section().textContent).toMatch(
        /se descartaron\. Vuelve a pedirlas/,
      ),
    )
    expect(within(section()).queryByRole('list')).toBeNull()
    expect(section().textContent).not.toMatch(/generación en curso/)
    ask()
    await within(section()).findByRole('heading', { name: 'Una calculadora' })
    expect(calls()).toHaveLength(2)
  })

  it('el contenido demasiado grande explica el motivo y que no se recorta', async () => {
    await open()
    api.failNext(
      'POST',
      SUGGESTIONS,
      jsonResponse(422, {
        statusCode: 422,
        message: 'x',
        reason: 'CONTENT_TOO_LARGE',
      }),
    )
    ask()
    const alert = await within(section()).findByRole('alert')
    expect(alert.textContent).toMatch(/demasiado contenido/)
    expect(alert.textContent).toMatch(/no se recorta nada/)
    expect(alert.textContent).toMatch(/Desmarca algunas lecciones/)
    expect(within(section()).queryByRole('list')).toBeNull()
  })
})

describe('las ideas siguen al temario y al marcado', () => {
  async function withIdeas() {
    await open()
    ask()
    await within(section()).findByRole('heading', { name: 'Una calculadora' })
  }
  const gone = () =>
    expect(
      within(section()).queryByRole('heading', { name: 'Una calculadora' }),
    ).toBeNull()

  it('marcar una lección retira las ideas', async () => {
    await withIdeas()
    fireEvent.click(toggle('Lección B'))
    await waitFor(gone)
    expect(
      within(section()).getByRole('button', { name: 'Pedir sugerencias' }),
    ).toBeInTheDocument()
  })

  it('desmarcar una lección retira las ideas', async () => {
    await withIdeas()
    fireEvent.click(toggle('Lección A'))
    await waitFor(gone)
  })

  it('marcar y volver a desmarcar no hace reaparecer las ideas', async () => {
    await withIdeas()
    fireEvent.click(toggle('Lección B'))
    await waitFor(gone)
    await waitFor(() =>
      expect(toggle('Lección B')).toHaveAttribute('aria-pressed', 'true'),
    )
    fireEvent.click(toggle('Lección B'))
    await waitFor(() =>
      expect(toggle('Lección B')).toHaveAttribute('aria-pressed', 'false'),
    )
    gone()
  })

  it('eliminar una lección retira las ideas', async () => {
    await withIdeas()
    fireEvent.click(
      screen.getByRole('button', { name: 'Eliminar lección «Lección B»' }),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Confirmar eliminación' }),
    )
    await waitFor(gone)
  })

  it('añadir un bloque retira las ideas', async () => {
    await withIdeas()
    fireEvent.click(screen.getByRole('button', { name: /Añadir bloque/ }))
    fireEvent.change(screen.getByLabelText(/Título/), {
      target: { value: 'Módulo 3' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(gone)
  })

  it('una operación rechazada no las retira', async () => {
    await withIdeas()
    api.failNext('PUT', /\/completion$/, failure(400))
    fireEvent.click(toggle('Lección B'))
    await screen.findByText(/no se aplicó/i)
    expect(
      within(section()).getByRole('heading', { name: 'Una calculadora' }),
    ).toBeInTheDocument()
  })

  it('un cambio durante la generación descarta el resultado y avisa', async () => {
    await open()
    const release = api.holdNext('POST', SUGGESTIONS)
    ask()
    await within(section()).findByRole('status')

    fireEvent.click(toggle('Lección B'))
    await waitFor(() =>
      expect(toggle('Lección B')).toHaveAttribute('aria-pressed', 'true'),
    )
    release()

    await waitFor(() => expect(section().textContent).toMatch(/se descartaron/))
    expect(
      within(section()).queryByRole('heading', { name: 'Una calculadora' }),
    ).toBeNull()
    expect(
      within(section()).getByRole('button', { name: 'Pedir sugerencias' }),
    ).toBeInTheDocument()
    expect(calls()).toHaveLength(1)

    ask()
    await within(section()).findByRole('heading', { name: 'Una calculadora' })
  })

  it('un error que llega tras un cambio se muestra tal cual, con reintento', async () => {
    await open()
    api.failNext('POST', SUGGESTIONS, failure(502))
    const release = api.holdNext('POST', SUGGESTIONS)
    ask()
    await within(section()).findByRole('status')
    fireEvent.click(toggle('Lección B'))
    await waitFor(() =>
      expect(toggle('Lección B')).toHaveAttribute('aria-pressed', 'true'),
    )
    release()
    await within(section()).findByRole('alert')
  })
})
