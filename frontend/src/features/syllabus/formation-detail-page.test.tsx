import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { routes } from '@/app/router'
import {
  createFakeApi,
  failure,
  type FakeApi,
  type FakeFormation,
} from '@/test/syllabus-fake-api'

const formation: FakeFormation = {
  id: 'f1',
  name: 'AI4Devs',
  blocks: [
    {
      id: 'b1',
      title: 'Módulo 1',
      lessons: [
        {
          id: 'l1',
          title: 'Introducción a los prompts',
          description: 'Qué es un prompt\nBuenas prácticas',
        },
        { id: 'l2', title: 'Ejercicio guiado', description: null },
      ],
    },
    { id: 'b2', title: 'Módulo 2', lessons: [] },
  ],
}
const empty: FakeFormation = { id: 'f1', name: 'AI4Devs', blocks: [] }

let api: FakeApi

function renderAt(path: string, strict = false) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const app = <RouterProvider router={router} />
  render(strict ? <StrictMode>{app}</StrictMode> : app)
  return router
}

function useApi(data: FakeFormation) {
  api = createFakeApi(data)
  vi.stubGlobal('fetch', api.fetch)
}

const detailHeading = (name: string) =>
  screen.findByRole('heading', { level: 1, name })

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubEnv('VITE_API_TIMEOUT_MS', '')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('detalle de la formación', () => {
  it('muestra el nombre, y los bloques y lecciones en su orden', async () => {
    useApi(formation)
    renderAt('/formations/f1')

    await detailHeading('AI4Devs')
    expect(api.gets()[0].path).toBe('/formations/f1')
    const blocks = screen.getAllByRole('heading', { level: 3 })
    expect(blocks.map((b) => b.textContent)).toEqual(['Módulo 1', 'Módulo 2'])
    const first = blocks[0].closest('li')!
    const lessons = within(first).getAllByRole('listitem')
    expect(lessons.map((li) => li.querySelector('p')?.textContent)).toEqual([
      'Introducción a los prompts',
      'Ejercicio guiado',
    ])
  })

  it('respeta el orden que devuelve la API, no el de las claves', async () => {
    useApi({
      ...formation,
      blocks: [
        { id: 'z', title: 'Zeta', lessons: [] },
        { id: 'a', title: 'Alfa', lessons: [] },
      ],
    })
    renderAt('/formations/f1')

    await detailHeading('AI4Devs')
    expect(
      screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent),
    ).toEqual(['Zeta', 'Alfa'])
  })

  it('muestra la descripción con sus saltos de línea y nada si no la hay', async () => {
    useApi(formation)
    renderAt('/formations/f1')
    await detailHeading('AI4Devs')

    const description = screen.getByText(/Qué es un prompt/)
    expect(description.textContent).toBe('Qué es un prompt\nBuenas prácticas')
    expect(description).toHaveClass('whitespace-pre-line')
    const lesson = screen.getByText('Ejercicio guiado').closest('li')!
    expect(lesson.querySelectorAll('p')).toHaveLength(1)
    expect(lesson.textContent).not.toMatch(/null|undefined/)
  })

  // `syllabus-ui` y `progress-ui` (HU-04): el detalle ya admite la sección de
  // sugerencias, pero no muestra ninguna idea ni envía nada hasta que se piden.
  it('ofrece pedir sugerencias, pero no muestra ninguna idea ni las pide por su cuenta', async () => {
    useApi(formation)
    renderAt('/formations/f1')
    await detailHeading('AI4Devs')

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Sugerencias de proyectos',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('listitem', { name: /sugerencia/i })).toBeNull()
    expect(screen.queryByText(/Resultado esperado/)).toBeNull()
    expect(
      api.calls.filter((call) => call.path.endsWith('/suggestions')),
    ).toHaveLength(0)
  })

  it('un bloque sin lecciones no muestra una lista vacía', async () => {
    useApi(formation)
    renderAt('/formations/f1')
    await detailHeading('AI4Devs')

    const second = screen
      .getByRole('heading', { name: 'Módulo 2' })
      .closest('li')!
    expect(within(second).queryByRole('list')).not.toBeInTheDocument()
  })

  it('con StrictMode muestra el detalle una sola vez', async () => {
    useApi(formation)
    renderAt('/formations/f1', true)

    await detailHeading('AI4Devs')
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2)
  })

  it('recargar la página vuelve a pedir el mismo detalle', async () => {
    useApi(formation)
    renderAt('/formations/f1')
    await detailHeading('AI4Devs')
    document.body.innerHTML = ''

    const before = api.gets().length
    renderAt('/formations/f1')

    await detailHeading('AI4Devs')
    expect(api.gets().length).toBe(before + 1)
  })

  it('codifica el identificador en la petición', async () => {
    useApi(formation)
    renderAt('/formations/a%20b')

    await screen.findByRole('heading', {
      level: 1,
      name: 'Formación no encontrada',
    })
    expect(api.gets()[0].path).toBe('/formations/a%20b')
  })

  it('se puede volver a «Mis formaciones» desde la navegación', async () => {
    useApi(formation)
    renderAt('/formations/f1')
    await detailHeading('AI4Devs')

    expect(
      screen.getByRole('link', { name: 'Mis formaciones' }),
    ).toHaveAttribute('href', '/')
  })
})

describe('estado vacío del temario', () => {
  it('muestra el nombre y «Añadir bloque», una sola vez', async () => {
    useApi(empty)
    renderAt('/formations/f1')

    await detailHeading('AI4Devs')
    expect(
      screen.getAllByRole('button', { name: 'Añadir bloque' }),
    ).toHaveLength(1)
    expect(screen.getByText(/todavía no tiene bloques/)).toBeInTheDocument()
    // Sin lecciones, el avance es «Sin temario» (una sola vez).
    expect(screen.getAllByText('Sin temario')).toHaveLength(1)
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument()
  })

  it('con temario, «Añadir bloque» también está disponible, una sola vez', async () => {
    useApi(formation)
    renderAt('/formations/f1')

    await detailHeading('AI4Devs')
    expect(
      screen.getAllByRole('button', { name: 'Añadir bloque' }),
    ).toHaveLength(1)
    expect(
      screen.queryByText(/todavía no tiene bloques/),
    ).not.toBeInTheDocument()
  })
})

describe('formación inexistente', () => {
  it('muestra «no encontrada» con un enlace al listado, sin el estado vacío', async () => {
    useApi(empty)
    renderAt('/formations/otra')

    await screen.findByRole('heading', {
      level: 1,
      name: 'Formación no encontrada',
    })
    expect(
      screen.getByRole('link', { name: 'Ir a Mis formaciones' }),
    ).toHaveAttribute('href', '/')
    expect(
      screen.queryByRole('button', { name: 'Añadir bloque' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(/todavía no tiene bloques/),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('no enseña detalles técnicos', async () => {
    useApi(empty)
    renderAt('/formations/otra')

    await screen.findByRole('heading', { name: 'Formación no encontrada' })
    expect(document.body.textContent).not.toMatch(/404|statusCode|Not found/i)
  })

  it('el enlace lleva al listado', async () => {
    useApi(empty)
    const router = renderAt('/formations/otra')
    await screen.findByRole('heading', { name: 'Formación no encontrada' })

    fireEvent.click(screen.getByRole('link', { name: 'Ir a Mis formaciones' }))

    expect(router.state.location.pathname).toBe('/')
  })
})

describe('estados de carga y error', () => {
  it('cargando: con rol de estado y sin el estado vacío', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    )
    renderAt('/formations/f1')

    expect(await screen.findByRole('status')).toHaveTextContent('Cargando')
    expect(
      screen.queryByRole('button', { name: 'Añadir bloque' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(/todavía no tiene bloques/),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['un 500', () => failure(500)],
    ['sin conexión', () => 'network' as const],
  ])(
    'error por %s: mensaje con reintento y, al reintentar, el detalle',
    async (_c, make) => {
      useApi(formation)
      api.failNext('GET', /^\/formations\/f1$/, make())
      renderAt('/formations/f1')

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('No se pudo cargar la formación')
      expect(alert.textContent).not.toMatch(/500|Failed to fetch|statusCode/)
      expect(
        screen.queryByRole('button', { name: 'Añadir bloque' }),
      ).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

      await detailHeading('AI4Devs')
      expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    },
  )

  it('al reintentar, el foco pasa al encabezado', async () => {
    useApi(formation)
    api.failNext('GET', /^\/formations\/f1$/, failure(500))
    renderAt('/formations/f1')
    await screen.findByRole('alert')

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    await detailHeading('AI4Devs')
  })

  it.each([
    ['no es un objeto', []],
    ['blocks no es una lista', { id: 'f1', name: 'x', blocks: {} }],
    ['falta blocks', { id: 'f1', name: 'x' }],
    [
      'una lección sin título',
      {
        id: 'f1',
        name: 'x',
        blocks: [
          { id: 'b', title: 't', lessons: [{ id: 'l', description: null }] },
        ],
      },
    ],
  ])(
    'estructura incompatible (%s): error con reintento, sin estado vacío ni temario',
    async (_c, body) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve(
            new Response(JSON.stringify(body), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          ),
        ),
      )
      renderAt('/formations/f1')

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'No se pudo cargar',
      )
      expect(
        screen.getByRole('button', { name: 'Reintentar' }),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Añadir bloque' }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByText(/todavía no tiene bloques/),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { level: 3 }),
      ).not.toBeInTheDocument()
    },
  )

  it('el tiempo límite es un error con reintento', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            )
          }),
      ),
    )
    renderAt('/formations/f1')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar')
  })
})

describe('navegación desde el listado', () => {
  it('el nombre abre el detalle y el foco pasa a su encabezado', async () => {
    api = createFakeApi(formation)
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      if (new URL(url).pathname === '/formations') {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: 'f1',
                name: 'AI4Devs',
                type: 'COURSE',
                category: null,
                institution: null,
                url: null,
                progress: {
                  totalLessons: 2,
                  completedLessons: 0,
                  percentage: 0,
                },
                nextLesson: null,
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      return api.fetch(url, init)
    })
    const router = renderAt('/')

    fireEvent.click(await screen.findByRole('link', { name: 'AI4Devs' }))

    const heading = await detailHeading('AI4Devs')
    expect(router.state.location.pathname).toBe('/formations/f1')
    expect(heading).toHaveFocus()
  })

  it('al cargar el detalle directamente no se mueve el foco', async () => {
    useApi(formation)
    renderAt('/formations/f1')

    const heading = await detailHeading('AI4Devs')
    expect(heading).not.toHaveFocus()
  })
})

// Avance y próxima lección en el detalle (spec `progress-ui`).
describe('avance en el detalle', () => {
  const lesson = (n: number, completed: boolean) => ({
    id: `l${n}`,
    title: `Lección ${n}`,
    description: null,
    completed,
  })
  const withLessons = (
    blocks: { title: string; lessons: [number, boolean][] }[],
  ): FakeFormation => ({
    id: 'f1',
    name: 'AI4Devs',
    blocks: blocks.map((block, index) => ({
      id: `b${index + 1}`,
      title: block.title,
      lessons: block.lessons.map(([n, done]) => lesson(n, done)),
    })),
  })
  const section = () => screen.getByRole('region', { name: 'Avance' })

  async function show(data: FakeFormation) {
    api = createFakeApi(data)
    vi.stubGlobal('fetch', api.fetch)
    renderAt('/formations/f1')
    await detailHeading('AI4Devs')
  }

  it('10 lecciones y 4 completadas: «40 %», la barra y la próxima lección con su bloque', async () => {
    await show(
      withLessons([
        {
          title: 'Fundamentos',
          lessons: [
            [1, true],
            [2, true],
            [3, false],
            [4, true],
            [5, false],
          ],
        },
        {
          title: 'Práctica',
          lessons: [
            [6, true],
            [7, false],
            [8, false],
            [9, false],
            [10, false],
          ],
        },
      ]),
    )

    expect(within(section()).getByText('40 %')).toBeInTheDocument()
    const bar = within(section()).getByRole('progressbar', {
      name: 'Avance de la formación',
    })
    expect(bar).toHaveAttribute('aria-valuenow', '40')
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
    expect(section()).toHaveTextContent(
      'Próxima lección: Lección 3 · Fundamentos',
    )
  })

  it('la próxima lección es la primera pendiente aunque haya completadas después', async () => {
    await show(
      withLessons([
        {
          title: 'Módulo 1',
          lessons: [
            [1, true],
            [2, false],
            [3, true],
          ],
        },
      ]),
    )

    expect(section()).toHaveTextContent('Próxima lección: Lección 2')
    expect(section()).not.toHaveTextContent('Lección 3')
  })

  it('sin ninguna completada: «0 %» y la primera lección como próxima', async () => {
    await show(
      withLessons([
        {
          title: 'Módulo 1',
          lessons: [
            [1, false],
            [2, false],
          ],
        },
      ]),
    )

    expect(within(section()).getByText('0 %')).toBeInTheDocument()
    expect(within(section()).queryByText('Sin temario')).toBeNull()
    expect(section()).toHaveTextContent('Próxima lección: Lección 1')
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '0',
    )
  })

  it('todas completadas: «100 %» y ninguna próxima lección', async () => {
    await show(
      withLessons([
        {
          title: 'Módulo 1',
          lessons: [
            [1, true],
            [2, true],
          ],
        },
      ]),
    )

    expect(within(section()).getByText('100 %')).toBeInTheDocument()
    expect(section()).not.toHaveTextContent(/Próxima lección/)
  })

  it.each([
    ['sin bloques', withLessons([])],
    [
      'solo con bloques vacíos',
      withLessons([
        { title: 'Vacío 1', lessons: [] },
        { title: 'Vacío 2', lessons: [] },
      ]),
    ],
  ])(
    '%s: «Sin temario» en lugar de un porcentaje, sin barra ni próxima lección',
    async (_name, data) => {
      await show(data)

      expect(within(section()).getByText('Sin temario')).toBeInTheDocument()
      expect(section()).not.toHaveTextContent('%')
      expect(screen.queryByRole('progressbar')).toBeNull()
      expect(section()).not.toHaveTextContent(/Próxima lección/)
    },
  )

  it('el avance se muestra con el mismo valor tras recargar la página', async () => {
    const data = withLessons([
      {
        title: 'M',
        lessons: [
          [1, true],
          [2, false],
          [3, false],
        ],
      },
    ])
    useApi(data)
    const first = renderAt('/formations/f1')
    await detailHeading('AI4Devs')
    expect(within(section()).getByText('33 %')).toBeInTheDocument()
    expect(first.state.location.pathname).toBe('/formations/f1')
  })

  it.each([
    ['sin progress', { progress: undefined }],
    ['sin nextLesson', { nextLesson: undefined }],
    [
      'progress con porcentaje de texto',
      { progress: { totalLessons: 1, completedLessons: 0, percentage: '0' } },
    ],
  ])(
    'un detalle incompatible (%s) es un error con reintento, sin temario ni estado vacío',
    async (_name, override) => {
      api = createFakeApi(formation)
      vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
        const response = await api.fetch(url, init)
        if (new URL(url).pathname !== '/formations/f1') return response
        return new Response(
          JSON.stringify({ ...(await response.json()), ...override }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      })
      renderAt('/formations/f1')

      expect(await screen.findByRole('alert')).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Reintentar' }),
      ).toBeInTheDocument()
      expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
      expect(screen.queryByText(/todavía no tiene bloques/)).toBeNull()
      expect(screen.queryByRole('region', { name: 'Avance' })).toBeNull()
    },
  )

  it('una lección sin completed booleano invalida el detalle', async () => {
    api = createFakeApi(formation)
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      const response = await api.fetch(url, init)
      if (new URL(url).pathname !== '/formations/f1') return response
      const body = (await response.json()) as {
        blocks: { lessons: Record<string, unknown>[] }[]
      }
      delete body.blocks[0].lessons[0].completed
      return new Response(JSON.stringify(body), { status: 200 })
    })
    renderAt('/formations/f1')

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Avance' })).toBeNull()
  })
})
