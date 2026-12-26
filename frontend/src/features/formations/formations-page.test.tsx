import {
  act,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from '@testing-library/react'
import { StrictMode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { routes } from '@/app/router'
import type { Formation } from '@/lib/api/formations'

const fetchMock = vi.fn()

const make = (overrides: Partial<Formation> = {}): Formation => ({
  id: crypto.randomUUID(),
  name: 'Curso de React',
  type: 'COURSE',
  category: null,
  institution: null,
  url: null,
  // Una formación nueva no tiene lecciones.
  progress: { totalLessons: 0, completedLessons: 0, percentage: null },
  nextLesson: null,
  ...overrides,
})

// El avance de una formación con `total` lecciones y `done` completadas.
const withProgress = (
  total: number,
  done: number,
  nextLesson: Formation['nextLesson'],
): Partial<Formation> => ({
  progress: {
    totalLessons: total,
    completedLessons: done,
    percentage: total === 0 ? null : Math.floor((done * 100) / total),
  },
  nextLesson,
})

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

function renderList(path = '/', strict = false) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const app = <RouterProvider router={router} />
  render(strict ? <StrictMode>{app}</StrictMode> : app)
  return router
}

// Cada llamada recibe una respuesta nueva: el cuerpo solo se lee una vez.
const respond = (make: () => Response) =>
  fetchMock.mockImplementation(() => Promise.resolve(make()))

const heading = () =>
  screen.findByRole('heading', { level: 1, name: 'Mis formaciones' })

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

describe('listado', () => {
  it('muestra todas las formaciones en el orden recibido y la acción de añadir', async () => {
    respond(() =>
      json(200, [
        make({ id: '1', name: 'Tercera' }),
        make({ id: '2', name: 'Primera' }),
        make({ id: '3', name: 'Segunda' }),
      ]),
    )
    renderList()
    await heading()

    const items = await screen.findAllByRole('listitem')
    expect(
      items.map((li) => within(li).getByRole('heading').textContent),
    ).toEqual(['Tercera', 'Primera', 'Segunda'])
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/formations')
    expect(
      screen.getByRole('link', { name: 'Añadir formación' }),
    ).toHaveAttribute('href', '/formations/new')
  })

  it('muestra todos los datos', async () => {
    respond(() =>
      json(200, [
        make({
          name: 'Máster en IA',
          type: 'MASTERS',
          institution: 'Universidad Nivelia',
          category: 'Inteligencia artificial',
        }),
      ]),
    )
    renderList()
    const item = await screen.findByRole('listitem')
    expect(within(item).getByText('Máster en IA')).toBeInTheDocument()
    expect(within(item).getByText('Maestría')).toBeInTheDocument()
    expect(within(item).getByText('Universidad Nivelia')).toBeInTheDocument()
    expect(
      within(item).getByText('Inteligencia artificial'),
    ).toBeInTheDocument()
    // Sin lecciones, el avance es «Sin temario».
    expect(within(item).getByText('Sin temario')).toBeInTheDocument()
  })

  it('con solo los obligatorios no hay etiquetas vacías ni «null»', async () => {
    respond(() => json(200, [make()]))
    renderList()
    const item = await screen.findByRole('listitem')
    expect(within(item).getByText('Curso')).toBeInTheDocument()
    expect(within(item).queryByText(/Institución/)).not.toBeInTheDocument()
    expect(within(item).queryByText(/Categoría/)).not.toBeInTheDocument()
    expect(item.textContent).not.toMatch(/null|undefined/)
    // El nombre enlaza al detalle, pero no hay enlace a la formación original.
    expect(
      within(item).queryByRole('link', { name: 'Ver formación original' }),
    ).not.toBeInTheDocument()
  })

  it('el nombre es un enlace al detalle de esa formación, en la misma pestaña', async () => {
    respond(() =>
      json(200, [
        make({ id: 'abc-1', name: 'Primera' }),
        make({ id: 'abc-2', name: 'Segunda' }),
      ]),
    )
    renderList()
    await screen.findAllByRole('listitem')

    const first = screen.getByRole('link', { name: 'Primera' })
    const second = screen.getByRole('link', { name: 'Segunda' })
    expect(first).toHaveAttribute('href', '/formations/abc-1')
    expect(second).toHaveAttribute('href', '/formations/abc-2')
    expect(first).not.toHaveAttribute('target')
    // El enlace sigue dentro del encabezado de la tarjeta.
    expect(first.closest('h2')).not.toBeNull()
  })

  it('codifica el identificador en la ruta del detalle', async () => {
    respond(() => json(200, [make({ id: 'a b/c', name: 'Rara' })]))
    renderList()

    expect(await screen.findByRole('link', { name: 'Rara' })).toHaveAttribute(
      'href',
      '/formations/a%20b%2Fc',
    )
  })

  it('con URL, el nombre enlaza al detalle y el enlace original sigue siendo independiente', async () => {
    respond(() =>
      json(200, [
        make({ id: 'f-1', name: 'Con URL', url: 'https://example.com/curso' }),
      ]),
    )
    renderList()
    const item = await screen.findByRole('listitem')

    const name = within(item).getByRole('link', { name: 'Con URL' })
    const original = within(item).getByRole('link', {
      name: 'Ver formación original',
    })
    expect(name).toHaveAttribute('href', '/formations/f-1')
    expect(name).not.toHaveAttribute('target')
    expect(original).toHaveAttribute('href', 'https://example.com/curso')
    expect(original).toHaveAttribute('target', '_blank')
    expect(original).toHaveAttribute('rel', 'noopener noreferrer')
    expect(within(item).getAllByRole('link')).toHaveLength(2)
  })

  it('muestra la etiqueta en español de los siete tipos', async () => {
    const types = [
      'COURSE',
      'SPECIALIZED_PROGRAM',
      'DIPLOMA',
      'MASTERS',
      'DOCTORATE',
      'SELF_STUDY_PATH',
      'OTHER',
    ] as const
    respond(() =>
      json(
        200,
        types.map((type, i) => make({ id: String(i), type, name: `F${i}` })),
      ),
    )
    renderList()
    const items = await screen.findAllByRole('listitem')
    const labels = [
      'Curso',
      'Programa especializado',
      'Diplomado',
      'Maestría',
      'Doctorado',
      'Ruta de autoestudio',
      'Otro',
    ]
    items.forEach((item, i) => {
      expect(within(item).getByText(labels[i])).toBeInTheDocument()
    })
  })
})

describe('avance y próxima lección', () => {
  const hooks = {
    id: 'l2',
    title: 'Hooks',
    blockId: 'b1',
    blockTitle: 'Fundamentos',
  }

  it('muestra el porcentaje y la próxima lección con el título de su bloque', async () => {
    respond(() => json(200, [make(withProgress(3, 1, hooks))]))
    renderList()
    const item = await screen.findByRole('listitem')

    expect(within(item).getByText('33 %')).toBeInTheDocument()
    expect(item).toHaveTextContent('Próxima lección: Hooks · Fundamentos')
    expect(within(item).queryByText('Sin temario')).not.toBeInTheDocument()
  })

  it('con lecciones y ninguna completada muestra 0 %, no «Sin temario»', async () => {
    respond(() => json(200, [make(withProgress(4, 0, hooks))]))
    renderList()
    const item = await screen.findByRole('listitem')

    expect(within(item).getByText('0 %')).toBeInTheDocument()
    expect(within(item).queryByText('Sin temario')).not.toBeInTheDocument()
    expect(item).toHaveTextContent('Próxima lección: Hooks')
  })

  it('completada: 100 % y sin próxima lección', async () => {
    respond(() => json(200, [make(withProgress(2, 2, null))]))
    renderList()
    const item = await screen.findByRole('listitem')

    expect(within(item).getByText('100 %')).toBeInTheDocument()
    expect(item).not.toHaveTextContent(/Próxima lección/)
  })

  it('sin lecciones: «Sin temario» en lugar de un porcentaje y sin próxima lección', async () => {
    respond(() => json(200, [make(withProgress(0, 0, null))]))
    renderList()
    const item = await screen.findByRole('listitem')

    expect(within(item).getByText('Sin temario')).toBeInTheDocument()
    expect(item).not.toHaveTextContent('%')
    expect(item).not.toHaveTextContent(/Próxima lección/)
    expect(item.textContent).not.toMatch(/null|undefined|NaN/)
  })

  it('cada tarjeta muestra su propio avance, en el orden recibido', async () => {
    respond(() =>
      json(200, [
        make({ id: '1', name: 'Una', ...withProgress(10, 4, hooks) }),
        make({ id: '2', name: 'Otra', ...withProgress(0, 0, null) }),
        make({ id: '3', name: 'Tercera', ...withProgress(1, 1, null) }),
      ]),
    )
    renderList()
    const items = await screen.findAllByRole('listitem')

    expect(items[0]).toHaveTextContent('40 %')
    expect(items[1]).toHaveTextContent('Sin temario')
    expect(items[2]).toHaveTextContent('100 %')
  })

  it('la próxima lección es texto sin enlace propio: el único enlace al detalle es el del nombre', async () => {
    respond(() =>
      json(200, [
        make({ id: 'f-1', name: 'Con avance', ...withProgress(3, 1, hooks) }),
      ]),
    )
    renderList()
    const item = await screen.findByRole('listitem')

    expect(within(item).getAllByRole('link')).toHaveLength(1)
    expect(
      within(item).getByRole('link', { name: 'Con avance' }),
    ).toHaveAttribute('href', '/formations/f-1')
    expect(
      within(item).queryByRole('link', { name: /Hooks|Fundamentos/ }),
    ).not.toBeInTheDocument()
  })

  it('el nombre sigue enlazando al detalle y la URL original se abre en pestaña nueva', async () => {
    respond(() =>
      json(200, [
        make({
          id: 'f-2',
          name: 'Con URL',
          url: 'https://example.com/curso',
          ...withProgress(3, 1, hooks),
        }),
      ]),
    )
    renderList()
    const item = await screen.findByRole('listitem')

    expect(within(item).getByRole('link', { name: 'Con URL' })).toHaveAttribute(
      'href',
      '/formations/f-2',
    )
    const original = within(item).getByRole('link', {
      name: 'Ver formación original',
    })
    expect(original).toHaveAttribute('target', '_blank')
    expect(original).toHaveAttribute('rel', 'noopener noreferrer')
    expect(within(item).getAllByRole('link')).toHaveLength(2)
  })

  it('no hay sugerencias ni otros indicadores del temario', async () => {
    respond(() => json(200, [make(withProgress(3, 1, hooks))]))
    renderList()
    await screen.findByRole('listitem')

    expect(screen.queryByText(/sugerenc/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/bloques?\b/i)).not.toBeInTheDocument()
  })

  it.each([
    ['sin progress', { progress: undefined }],
    [
      'progress con porcentaje fuera de rango',
      {
        progress: { totalLessons: 1, completedLessons: 1, percentage: 150 },
      },
    ],
    ['sin nextLesson', { nextLesson: undefined }],
    [
      'nextLesson sin título de bloque',
      {
        nextLesson: { id: 'l', title: 't', blockId: 'b' },
      },
    ],
  ])(
    'una respuesta con estructura incompatible (%s) es un error con reintento',
    async (_name, override) => {
      respond(() =>
        json(200, [
          make({ name: 'Buena' }),
          { ...make({ name: 'Mala' }), ...override },
        ]),
      )
      renderList()

      expect(await screen.findByRole('alert')).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Reintentar' }),
      ).toBeInTheDocument()
      expect(screen.queryByText('Buena')).not.toBeInTheDocument()
      expect(screen.queryByText('Mala')).not.toBeInTheDocument()
      expect(
        screen.queryByText('Aún no has añadido ninguna formación.'),
      ).not.toBeInTheDocument()
    },
  )

  it('el reintento muestra el avance vigente', async () => {
    respond(() => json(200, [{ ...make(), progress: null }]))
    renderList()
    await screen.findByRole('alert')

    respond(() =>
      json(200, [make({ name: 'Ya', ...withProgress(2, 1, hooks) })]),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    const item = await screen.findByRole('listitem')
    expect(item).toHaveTextContent('50 %')
  })
})

describe('enlace a la formación original', () => {
  it.each([
    'https://example.com/curso',
    'http://localhost:8080/x?a=b&c=d',
    'HTTPS://example.com',
    'Http://Example.com/Ruta',
  ])('%s: enlace sin modificar, en pestaña nueva', async (url) => {
    respond(() => json(200, [make({ url })]))
    renderList()
    const link = await screen.findByRole('link', {
      name: 'Ver formación original',
    })
    expect(link.getAttribute('href')).toBe(url)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it.each([
    null,
    'ftp://example.com',
    'javascript:alert(1)',
    'example.com',
    'data:text/html,x',
  ])('sin enlace para %j', async (url) => {
    respond(() => json(200, [make({ url })]))
    renderList()
    await screen.findByRole('listitem')
    expect(
      screen.queryByRole('link', { name: 'Ver formación original' }),
    ).not.toBeInTheDocument()
  })
})

describe('estados', () => {
  it('con StrictMode, que repite el efecto, muestra el listado una vez', async () => {
    respond(() => json(200, [make({ name: 'Solo una' })]))
    renderList('/', true)
    expect(await screen.findAllByText('Solo una')).toHaveLength(1)
  })

  it('cargando: con rol de estado y sin el estado vacío', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}))
    renderList()
    await heading()
    expect(screen.getByRole('status')).toHaveTextContent('Cargando formaciones')
    expect(screen.queryByText(/Aún no has añadido/)).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('vacío: mensaje y una sola acción de añadir', async () => {
    respond(() => json(200, []))
    renderList()
    expect(
      await screen.findByText('Aún no has añadido ninguna formación.'),
    ).toBeInTheDocument()
    const links = screen.getAllByRole('link', { name: 'Añadir formación' })
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAttribute('href', '/formations/new')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['500', () => json(500, { message: 'secreto-tecnico' })],
    ['404', () => json(404, {})],
    ['no es una lista', () => json(200, { formations: [] })],
    ['elemento incompatible', () => json(200, [make(), { id: 1 }])],
    [
      'tipo desconocido',
      () => json(200, [make(), { ...make(), type: 'BOOTCAMP' }]),
    ],
  ])(
    'error (%s): alerta con reintento, sin listado ni estado vacío',
    async (_n, response) => {
      fetchMock.mockImplementation(() => Promise.resolve(response()))
      renderList()
      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('No se pudieron cargar las formaciones')
      expect(alert.textContent).not.toMatch(/secreto|500|404|undefined/)
      expect(
        within(alert).getByRole('button', { name: 'Reintentar' }),
      ).toBeInTheDocument()
      expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
      expect(screen.queryByText(/Aún no has añadido/)).not.toBeInTheDocument()
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    },
  )

  it('error por fallo de red y por falta de VITE_API_URL', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    renderList()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Reintentar' }),
    ).toBeInTheDocument()
  })

  it('sin VITE_API_URL muestra el error y no envía nada', async () => {
    vi.stubEnv('VITE_API_URL', '')
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    renderList()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it('tiempo límite: sin respuesta tras el límite muestra el error con reintento', async () => {
    vi.useFakeTimers()
    vi.stubEnv('VITE_API_TIMEOUT_MS', '15000')
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          )
        }),
    )
    renderList()
    await act(() => vi.advanceTimersByTimeAsync(14_999))
    expect(screen.getByRole('status')).toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Reintentar' }),
    ).toBeInTheDocument()
  })

  it('reintento: muestra el listado y el foco pasa al encabezado', async () => {
    fetchMock.mockResolvedValueOnce(json(500, {}))
    fetchMock.mockResolvedValueOnce(
      json(200, [make({ name: 'Tras reintentar' })]),
    )
    renderList()
    const retry = await screen.findByRole('button', { name: 'Reintentar' })
    retry.focus()

    fireEvent.click(retry)
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).toHaveFocus(),
    )
    expect(await screen.findByText('Tras reintentar')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('vuelve a pedir el listado cada vez que se entra desde otra vista', async () => {
    fetchMock.mockResolvedValueOnce(json(200, [make({ name: 'Antes' })]))
    fetchMock.mockResolvedValueOnce(
      json(200, [make({ name: 'Antes' }), make({ name: 'Después' })]),
    )
    const router = renderList()
    expect(await screen.findByText('Antes')).toBeInTheDocument()

    await act(() => router.navigate('/otra-vista'))
    await act(() => router.navigate('/'))
    expect(await screen.findByText('Después')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('al salir cancela la petición pendiente y no cambia nada después', async () => {
    let signal: AbortSignal | undefined
    let resolve: (value: Response) => void = () => {}
    fetchMock.mockImplementation((_url: string, init: RequestInit) => {
      signal = init.signal ?? undefined
      return new Promise<Response>((r) => (resolve = r))
    })
    const router = renderList()
    await heading()
    await act(() => router.navigate('/otra-vista'))
    expect(signal?.aborted).toBe(true)
    resolve(json(200, [make({ name: 'Tardía' })]))
    await act(async () => {})
    expect(screen.queryByText('Tardía')).not.toBeInTheDocument()
  })
})
