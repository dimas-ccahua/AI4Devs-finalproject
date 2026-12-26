import {
  act,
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
  type FakeApi,
  type FakeFormation,
} from '@/test/syllabus-fake-api'

// Marcar y desmarcar lecciones desde el detalle (spec `progress-ui`), a través
// de la interfaz y la API falsa. Un bloque con cuatro lecciones y otro con una.
const data = (done: string[] = []): FakeFormation => ({
  id: 'f1',
  name: 'AI4Devs',
  blocks: [
    {
      id: 'b1',
      title: 'Módulo 1',
      lessons: ['A', 'B', 'C', 'D'].map((letter, index) => ({
        id: `l${index + 1}`,
        title: `Lección ${letter}`,
        description: null,
        completed: done.includes(`l${index + 1}`),
      })),
    },
    {
      id: 'b2',
      title: 'Módulo 2',
      lessons: [
        {
          id: 'l5',
          title: 'Lección E',
          description: null,
          completed: done.includes('l5'),
        },
      ],
    },
  ],
})

let api: FakeApi
let router: ReturnType<typeof createMemoryRouter>

async function open(model: FakeFormation = data()) {
  api = createFakeApi(model)
  vi.stubGlobal('fetch', api.fetch)
  router = createMemoryRouter(routes, { initialEntries: ['/formations/f1'] })
  render(<RouterProvider router={router} />)
  // La primera prueba del archivo arranca en frío y, con todas las suites en
  // paralelo, puede pasar del segundo que `findBy` espera por defecto.
  await screen.findByRole(
    'heading',
    { level: 1, name: 'AI4Devs' },
    { timeout: 5000 },
  )
}

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubEnv('VITE_API_TIMEOUT_MS', '')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

// Lectura de lo que se ve.
const toggle = (title: string) =>
  screen.getByRole('button', { name: `Completada: ${title}` })
const toggles = () => screen.getAllByRole('button', { name: /^Completada: / })
const pressed = (title: string) => toggle(title).getAttribute('aria-pressed')
const lessonItem = (title: string) => toggle(title).closest('li')!
const progress = () => screen.getByRole('region', { name: 'Avance' })
const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }))
const idle = () =>
  waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument())
const puts = () => api.writes().filter((call) => call.method === 'PUT')

describe('el control de cada lección', () => {
  it('hay uno por lección, con aria-pressed y un nombre que incluye su título', async () => {
    await open(data(['l2']))

    expect(toggles().map((t) => t.getAttribute('aria-label'))).toEqual([
      'Completada: Lección A',
      'Completada: Lección B',
      'Completada: Lección C',
      'Completada: Lección D',
      'Completada: Lección E',
    ])
    expect(pressed('Lección A')).toBe('false')
    expect(pressed('Lección B')).toBe('true')
    // Un botón nativo: el navegador lo activa con Intro y con Espacio (la
    // comprobación con el teclado real está en Playwright).
    for (const control of toggles()) {
      expect(control.tagName).toBe('BUTTON')
      expect(control).toHaveAttribute('type', 'button')
    }
  })

  it('su texto visible es «Completada» y su nombre accesible empieza por él e incluye el título', async () => {
    await open()

    const control = toggle('Lección A')
    expect(control).toHaveTextContent(/^Completada$/)
    const name = control.getAttribute('aria-label')!
    expect(name.startsWith(control.textContent ?? '')).toBe(true)
    expect(name).toBe('Completada: Lección A')
    // No hay un texto aparte solo para lectores de pantalla que lo altere.
    expect(control.querySelector('.sr-only')).toBeNull()
  })

  it('el nombre accesible no cambia con el estado', async () => {
    await open()

    fireEvent.click(toggle('Lección A'))
    await idle()

    expect(pressed('Lección A')).toBe('true')
    expect(toggle('Lección A').getAttribute('aria-label')).toBe(
      'Completada: Lección A',
    )
  })

  it('el estado se distingue por un símbolo y por un texto, no solo por el color', async () => {
    await open(data(['l2']))

    const pending = lessonItem('Lección A')
    const done = lessonItem('Lección B')
    expect(pending.querySelector('svg')).toHaveClass('lucide-circle')
    expect(done.querySelector('svg')).toHaveClass('lucide-circle-check')
    expect(pending).toHaveTextContent('Pendiente')
    expect(done).not.toHaveTextContent('Pendiente')
    // El texto de estado se repite solo a la vista: no lo lee dos veces un
    // lector de pantalla.
    const state = within(pending).getByText('Pendiente')
    expect(state).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('marcar y desmarcar', () => {
  it('marcar: envía PUT con completed true, muestra la lección completada y recarga el detalle', async () => {
    await open()

    fireEvent.click(toggle('Lección A'))
    await idle()

    expect(puts()).toEqual([
      {
        method: 'PUT',
        path: '/lessons/l1/completion',
        body: { completed: true },
      },
    ])
    expect(pressed('Lección A')).toBe('true')
    expect(lessonItem('Lección A')).toHaveTextContent('Completada')
    expect(lessonItem('Lección A')).not.toHaveTextContent('Pendiente')
    // El detalle se vuelve a pedir: lo que se ve es lo que confirmó la API.
    expect(api.gets()).toHaveLength(2)
    expect(api.model.blocks[0].lessons[0].completed).toBe(true)
  })

  it('desmarcar: envía PUT con completed false, sin pedir confirmación', async () => {
    await open(data(['l1']))

    fireEvent.click(toggle('Lección A'))

    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(screen.queryByText(/Confirmar/)).not.toBeInTheDocument()
    await idle()
    expect(puts()).toEqual([
      {
        method: 'PUT',
        path: '/lessons/l1/completion',
        body: { completed: false },
      },
    ])
    expect(pressed('Lección A')).toBe('false')
    expect(lessonItem('Lección A')).toHaveTextContent('Pendiente')
  })

  it('el estado se conserva al recargar la página', async () => {
    await open()
    fireEvent.click(toggle('Lección C'))
    await idle()

    // Otra visita al mismo detalle, con el estado de la API.
    await act(() => router.navigate('/'))
    await act(() => router.navigate('/formations/f1'))

    await screen.findByRole('heading', { level: 1, name: 'AI4Devs' })
    expect(pressed('Lección C')).toBe('true')
    expect(pressed('Lección A')).toBe('false')
  })

  it('el avance y la próxima lección se actualizan con lo que devuelve la API', async () => {
    await open()
    expect(progress()).toHaveTextContent('0 %')
    expect(progress()).toHaveTextContent('Próxima lección: Lección A')

    fireEvent.click(toggle('Lección A'))
    await idle()
    expect(progress()).toHaveTextContent('20 %')
    expect(progress()).toHaveTextContent('Próxima lección: Lección B')

    fireEvent.click(toggle('Lección B'))
    await idle()
    expect(progress()).toHaveTextContent('40 %')
    expect(progress()).toHaveTextContent('Próxima lección: Lección C')
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '40',
    )
  })

  it('al completar la última pendiente: 100 % y ninguna próxima lección', async () => {
    await open(data(['l1', 'l2', 'l3', 'l4']))

    fireEvent.click(toggle('Lección E'))
    await idle()

    expect(progress()).toHaveTextContent('100 %')
    expect(progress()).not.toHaveTextContent(/Próxima lección/)
  })

  it('desmarcar una lección anterior devuelve la próxima lección a ella', async () => {
    await open(data(['l1', 'l2', 'l3']))
    expect(progress()).toHaveTextContent('Próxima lección: Lección D')

    fireEvent.click(toggle('Lección B'))
    await idle()

    expect(progress()).toHaveTextContent('Próxima lección: Lección B')
    expect(progress()).toHaveTextContent('40 %')
  })

  it('el foco permanece en el control de esa lección', async () => {
    await open()
    toggle('Lección B').focus()

    fireEvent.click(toggle('Lección B'))
    await idle()

    await waitFor(() => expect(toggle('Lección B')).toHaveFocus())
  })

  it('no cambia el orden ni el contenido de las lecciones', async () => {
    await open()

    fireEvent.click(toggle('Lección C'))
    await idle()

    expect(toggles().map((t) => t.getAttribute('aria-label'))).toEqual([
      'Completada: Lección A',
      'Completada: Lección B',
      'Completada: Lección C',
      'Completada: Lección D',
      'Completada: Lección E',
    ])
  })
})

describe('una operación a la vez', () => {
  it('dos pulsaciones seguidas envían una sola petición', async () => {
    await open()
    const release = api.holdNext('PUT', /\/lessons\/l1\/completion$/)

    fireEvent.click(toggle('Lección A'))
    fireEvent.click(toggle('Lección A'))
    release()
    await idle()

    expect(puts()).toHaveLength(1)
    expect(pressed('Lección A')).toBe('true')
  })

  it('con un marcado en curso, todos los controles son aria-disabled y pulsarlos no envía nada', async () => {
    await open()
    const release = api.holdNext('PUT', /\/lessons\/l1\/completion$/)

    fireEvent.click(toggle('Lección A'))
    await screen.findByRole('status')

    for (const control of toggles()) {
      expect(control).toHaveAttribute('aria-disabled', 'true')
    }
    fireEvent.click(toggle('Lección B'))
    expect(puts()).toHaveLength(1)
    release()
    await idle()
    expect(pressed('Lección B')).toBe('false')
    for (const control of toggles()) {
      expect(control).not.toHaveAttribute('aria-disabled')
    }
  })

  it('con otra operación del temario en curso, los controles son aria-disabled y no envían nada', async () => {
    await open()
    const release = api.holdNext('POST', /\/blocks\/b1\/move$/)

    click('Bajar bloque «Módulo 1»')
    await screen.findByRole('status')

    for (const control of toggles()) {
      expect(control).toHaveAttribute('aria-disabled', 'true')
    }
    fireEvent.click(toggle('Lección C'))
    expect(puts()).toHaveLength(0)
    release()
    await idle()
  })

  it('con un marcado en curso, abrir un formulario o una confirmación se ignora', async () => {
    await open()
    const release = api.holdNext('PUT', /\/lessons\/l1\/completion$/)

    fireEvent.click(toggle('Lección A'))
    await screen.findByRole('status')
    click('Editar lección «Lección B»')
    click('Eliminar lección «Lección C»')
    click('Añadir lección a «Módulo 1»')

    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    release()
    await idle()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })
})

describe('fallos al marcar o desmarcar', () => {
  const REJECTED =
    'No se pudo cambiar el estado de la lección. El cambio no se aplicó.'

  it.each([400, 413, 415, 422, 409])(
    'un %i es un rechazo: avisa de que no se aplicó, no cambia el estado y no recarga',
    async (status) => {
      await open()
      api.failNext('PUT', /completion$/, failure(status, 'x'))

      fireEvent.click(toggle('Lección A'))

      expect(await screen.findByRole('alert')).toHaveTextContent(REJECTED)
      await idle()
      expect(pressed('Lección A')).toBe('false')
      expect(progress()).toHaveTextContent('0 %')
      expect(api.gets()).toHaveLength(1)
      expect(
        screen.queryByRole('button', { name: 'Volver a cargar el temario' }),
      ).not.toBeInTheDocument()
      // Sin texto técnico de la API.
      expect(screen.getByRole('alert').textContent).not.toMatch(
        /statusCode|Bad Request|x$/,
      )
    },
  )

  it('un rechazo al desmarcar conserva la lección completada', async () => {
    await open(data(['l1']))
    api.failNext('PUT', /completion$/, failure(400, 'x'))

    fireEvent.click(toggle('Lección A'))

    expect(await screen.findByRole('alert')).toHaveTextContent(REJECTED)
    expect(pressed('Lección A')).toBe('true')
  })

  it('un 404: avisa de que la lección ya no existe y vuelve a cargar el detalle', async () => {
    await open()
    api.failNext('PUT', /completion$/, failure(404, 'Lesson not found'))

    fireEvent.click(toggle('Lección A'))

    expect(await screen.findByRole('alert')).toHaveTextContent('ya no existe')
    await waitFor(() => expect(api.gets()).toHaveLength(2))
    expect(
      screen.queryByRole('button', { name: 'Volver a cargar el temario' }),
    ).not.toBeInTheDocument()
  })

  it.each([
    ['sin conexión', 'network' as const],
    ['un 500', failure(500)],
    ['un 502', failure(502)],
    ['un 503', failure(503)],
    ['un 504', failure(504)],
    ['un 2xx inesperado', failure(202)],
  ])(
    '%s es un resultado incierto: avisa de que no se sabe si se guardó, ofrece recargar y no reintenta ni recarga solo',
    async (_name, result) => {
      await open()
      api.failNext('PUT', /completion$/, result)

      fireEvent.click(toggle('Lección A'))

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('No sabemos si el cambio se guardó')
      // No afirma que el servidor no guardó el cambio.
      expect(alert.textContent).not.toMatch(/no se guard|no se aplic|fall/i)
      expect(
        screen.getByRole('button', { name: 'Volver a cargar el temario' }),
      ).toBeInTheDocument()
      // Sin reintento ni recarga automáticos, aunque pase el tiempo.
      await idle()
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(puts()).toHaveLength(1)
      expect(api.gets()).toHaveLength(1)
      // El estado mostrado no cambia hasta que el usuario recarga.
      expect(pressed('Lección A')).toBe('false')
    },
  )

  it('un resultado incierto no es un rechazo: los avisos son distintos', async () => {
    await open()
    api.failNext('PUT', /completion$/, failure(500))
    fireEvent.click(toggle('Lección A'))
    const uncertain = (await screen.findByRole('alert')).textContent

    api.failNext('PUT', /completion$/, failure(400))
    fireEvent.click(toggle('Lección A'))
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).not.toBe(uncertain),
    )
    expect(screen.getByRole('alert')).toHaveTextContent(REJECTED)
  })

  it('recargar tras un resultado incierto pide el detalle sin reenviar y muestra el estado de la API', async () => {
    await open()
    api.failNext('PUT', /completion$/, 'network')
    fireEvent.click(toggle('Lección A'))
    await screen.findByRole('alert')
    // La API sí aplicó el cambio antes de perder la conexión.
    api.model.blocks[0].lessons[0].completed = true

    click('Volver a cargar el temario')

    await waitFor(() => expect(pressed('Lección A')).toBe('true'))
    expect(api.gets()).toHaveLength(2)
    expect(puts()).toHaveLength(1)
    await waitFor(() =>
      expect(screen.queryByRole('alert')).not.toBeInTheDocument(),
    )
  })

  it('tras un fallo se puede volver a pulsar y se envía una única petición nueva', async () => {
    await open()
    api.failNext('PUT', /completion$/, failure(400))
    fireEvent.click(toggle('Lección A'))
    await screen.findByRole('alert')
    await idle()

    fireEvent.click(toggle('Lección A'))
    await idle()

    expect(puts()).toHaveLength(2)
    expect(pressed('Lección A')).toBe('true')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('el aviso lleva el foco', async () => {
    await open()
    api.failNext('PUT', /completion$/, failure(400))

    fireEvent.click(toggle('Lección A'))

    await waitFor(() => expect(screen.getByRole('alert')).toHaveFocus())
  })
})

describe('el avance sigue al temario', () => {
  it('eliminar una lección completada recalcula el avance y la próxima lección', async () => {
    await open(data(['l1', 'l2']))
    expect(progress()).toHaveTextContent('40 %')

    click('Eliminar lección «Lección A»')
    click('Confirmar eliminación')
    await waitFor(() =>
      expect(screen.queryByText('Lección A')).not.toBeInTheDocument(),
    )

    expect(progress()).toHaveTextContent('25 %')
    expect(progress()).toHaveTextContent('Próxima lección: Lección C')
  })

  it('eliminar un bloque deja de contar sus lecciones', async () => {
    await open(data(['l1', 'l5']))
    expect(progress()).toHaveTextContent('40 %')

    click('Eliminar bloque «Módulo 2»')
    click('Confirmar eliminación')
    await waitFor(() =>
      expect(screen.queryByText('Lección E')).not.toBeInTheDocument(),
    )

    expect(progress()).toHaveTextContent('25 %')
  })

  it('eliminar todas las lecciones deja «Sin temario» y sin barra', async () => {
    await open({
      id: 'f1',
      name: 'AI4Devs',
      blocks: [
        {
          id: 'b1',
          title: 'Módulo 1',
          lessons: [
            {
              id: 'l1',
              title: 'Lección A',
              description: null,
              completed: true,
            },
          ],
        },
      ],
    })

    click('Eliminar lección «Lección A»')
    click('Confirmar eliminación')

    await waitFor(() =>
      expect(within(progress()).getByText('Sin temario')).toBeInTheDocument(),
    )
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(progress()).not.toHaveTextContent(/Próxima lección/)
  })

  it('añadir una lección a una formación completa quita el 100 % y la hace la próxima', async () => {
    await open(data(['l1', 'l2', 'l3', 'l4', 'l5']))
    expect(progress()).toHaveTextContent('100 %')

    click('Añadir lección a «Módulo 2»')
    fireEvent.change(screen.getByLabelText('Título de la lección'), {
      target: { value: 'Lección F' },
    })
    click('Guardar')

    await waitFor(() => expect(progress()).not.toHaveTextContent('100 %'))
    expect(progress()).toHaveTextContent('83 %')
    expect(progress()).toHaveTextContent('Próxima lección: Lección F')
    expect(progress()).toHaveTextContent('Módulo 2')
  })

  it('subir una lección pendiente por encima de la próxima la hace la próxima', async () => {
    await open(data(['l1']))
    expect(progress()).toHaveTextContent('Próxima lección: Lección B')

    click('Subir lección «Lección D»')
    await idle()
    click('Subir lección «Lección D»')
    await idle()

    // Orden: A (hecha), D, B, C → la primera pendiente es D.
    expect(progress()).toHaveTextContent('Próxima lección: Lección D')
  })

  it('editar el título de una lección completada conserva su estado y el avance', async () => {
    await open(data(['l1']))

    click('Editar lección «Lección A»')
    fireEvent.change(screen.getByLabelText('Título de la lección'), {
      target: { value: 'Lección A bis' },
    })
    click('Guardar')

    await screen.findByRole('button', { name: 'Completada: Lección A bis' })
    expect(pressed('Lección A bis')).toBe('true')
    expect(progress()).toHaveTextContent('20 %')
  })

  it('al volver a «Mis formaciones» el listado se pide de nuevo y muestra el avance actualizado', async () => {
    await open()
    fireEvent.click(toggle('Lección A'))
    await idle()

    await act(() => router.navigate('/'))

    expect(await screen.findByText('20 %')).toBeInTheDocument()
    expect(screen.getByRole('listitem')).toHaveTextContent(
      'Próxima lección: Lección B · Módulo 1',
    )
    expect(api.gets().map((call) => call.path)).toContain('/formations')
  })

  it('el listado y el detalle muestran el mismo avance', async () => {
    await open(data(['l1', 'l2', 'l3']))
    const detailText = progress().textContent

    await act(() => router.navigate('/'))
    const item = await screen.findByRole('listitem')

    expect(detailText).toContain('60 %')
    expect(item).toHaveTextContent('60 %')
    expect(detailText).toContain('Próxima lección: Lección D')
    expect(item).toHaveTextContent('Próxima lección: Lección D')
  })
})
