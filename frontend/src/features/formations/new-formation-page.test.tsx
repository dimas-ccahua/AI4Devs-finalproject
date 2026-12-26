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

import { UNCERTAIN_MESSAGE } from './server-errors'

const fetchMock = vi.fn()

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

type PostHandler = (init: RequestInit) => Promise<Response>

interface Setup {
  // Respuestas a POST, en orden; por defecto 201.
  post?: PostHandler[]
  list?: () => Response
}

function setup({ post = [], list = () => json(200, []) }: Setup = {}) {
  const queue = [...post]
  fetchMock.mockImplementation((_url: string, init: RequestInit) => {
    if (init.method === 'POST') {
      const next = queue.shift()
      return next ? next(init) : Promise.resolve(json(201, {}))
    }
    return Promise.resolve(list())
  })
}

// POST que no responde hasta que se resuelve a mano o se cancela con la señal.
function deferredPost() {
  let resolve: (response: Response) => void = () => {}
  let reject: (error: unknown) => void = () => {}
  const handler: PostHandler = (init) =>
    new Promise<Response>((res, rej) => {
      resolve = res
      reject = rej
      init.signal?.addEventListener('abort', () =>
        rej(new DOMException('Aborted', 'AbortError')),
      )
    })
  return {
    handler,
    resolve: (response: Response) => resolve(response),
    reject: (error: unknown) => reject(error),
  }
}

const posts = () =>
  fetchMock.mock.calls.filter(([, init]) => init.method === 'POST')
const postBody = (index = 0) => JSON.parse(posts()[index][1].body as string)

function renderForm(strict = false, entries = ['/formations/new']) {
  const router = createMemoryRouter(routes, {
    initialEntries: entries,
    initialIndex: entries.length - 1,
  })
  const app = <RouterProvider router={router} />
  render(strict ? <StrictMode>{app}</StrictMode> : app)
  return router
}

const field = (label: string | RegExp) => screen.getByLabelText(label)
const fill = (label: string | RegExp, value: string) =>
  fireEvent.change(field(label), { target: { value } })
const submit = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
const fillRequired = () => {
  fill(/^Nombre/, 'Curso de React')
  fill(/^Tipo de formación/, 'COURSE')
}
const listHeading = () =>
  screen.findByRole('heading', { level: 1, name: 'Mis formaciones' })
const formHeading = () =>
  screen.getByRole('heading', { level: 1, name: 'Añadir formación' })

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubEnv('VITE_API_TIMEOUT_MS', '')
  setup()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('formulario', () => {
  it('muestra los cinco campos con etiqueta visible y su obligatoriedad', () => {
    renderForm()
    expect(formHeading()).toBeInTheDocument()
    for (const label of [
      'Nombre (obligatorio)',
      'Tipo de formación (obligatorio)',
      'Categoría temática (opcional)',
      'Institución o plataforma (opcional)',
      'URL (opcional)',
    ]) {
      expect(screen.getByLabelText(label)).toBeVisible()
    }
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled()
  })

  it('el campo URL es de texto, para que el navegador no altere el valor', () => {
    renderForm()
    expect(field(/^URL/)).toHaveAttribute('type', 'text')
    expect(field(/^URL/)).toHaveAttribute('inputmode', 'url')
  })

  it('no preselecciona ningún tipo y ofrece exactamente los siete', () => {
    renderForm()
    const select = field(/^Tipo de formación/) as HTMLSelectElement
    expect(select.value).toBe('')
    expect(
      within(select)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([
      'Selecciona un tipo',
      'Curso',
      'Programa especializado',
      'Diplomado',
      'Maestría',
      'Doctorado',
      'Ruta de autoestudio',
      'Otro',
    ])
  })

  it('desde el listado, abrir el formulario lleva el foco a su encabezado', async () => {
    const router = renderForm(false, ['/'])
    await listHeading()
    await act(() => router.navigate('/formations/new'))
    await waitFor(() => expect(formHeading()).toHaveFocus())
  })

  it('cancelar vuelve al listado, con el foco en su encabezado, sin petición de creación', async () => {
    renderForm(false, ['/', '/formations/new'])
    fillRequired()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Mis formaciones' }),
      ).toHaveFocus(),
    )
    expect(posts()).toHaveLength(0)
  })
})

describe('validación en el cliente', () => {
  it('sin nombre ni tipo: ambos errores, descripción accesible, foco en el primero y sin petición', () => {
    renderForm()
    submit()
    const name = field(/^Nombre/)
    const type = field(/^Tipo de formación/)
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(type).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveAccessibleDescription('El nombre es obligatorio.')
    expect(type).toHaveAccessibleDescription('Selecciona un tipo de formación.')
    expect(name).toHaveFocus()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('un nombre en blanco es obligatorio', () => {
    renderForm()
    fill(/^Nombre/, '    ')
    fill(/^Tipo de formación/, 'OTHER')
    submit()
    expect(field(/^Nombre/)).toHaveAccessibleDescription(
      'El nombre es obligatorio.',
    )
    expect(field(/^Tipo de formación/)).not.toHaveAttribute('aria-invalid')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('con solo el tipo sin elegir, el foco va al tipo', () => {
    renderForm()
    fill(/^Nombre/, 'Algo')
    submit()
    expect(field(/^Tipo de formación/)).toHaveFocus()
  })

  it('una URL inválida muestra el error en su campo y el foco va a él', () => {
    renderForm()
    fillRequired()
    fill(/^URL/, 'example.com')
    submit()
    expect(field(/^URL/)).toHaveAttribute('aria-invalid', 'true')
    expect(field(/^URL/)).toHaveAccessibleDescription(/empiece por http/)
    expect(field(/^URL/)).toHaveFocus()
    expect(posts()).toHaveLength(0)
  })

  it.each([
    [
      'nombre de 201 emojis',
      /^Nombre/,
      String.fromCodePoint(0x1f600).repeat(201),
    ],
    ['categoría de 101', /^Categoría/, 'a'.repeat(101)],
    ['institución de 151', /^Institución/, 'a'.repeat(151)],
    ['U+0000 en el nombre', /^Nombre/, 'a' + String.fromCharCode(0)],
    [
      'suplente suelto en la categoría',
      /^Categoría/,
      'a' + String.fromCharCode(0xd83d),
    ],
  ])('%s: error y sin petición', (_n, label, value) => {
    renderForm()
    fillRequired()
    fill(label, value)
    submit()
    expect(field(label)).toHaveAttribute('aria-invalid', 'true')
    expect(posts()).toHaveLength(0)
  })

  it('corregir y volver a guardar: los errores desaparecen y se envía', async () => {
    renderForm()
    submit()
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument()

    fillRequired()
    submit()
    await listHeading()
    expect(posts()).toHaveLength(1)
  })

  it('los saltos de línea los elimina el campo: se valida y se envía lo que conserva', async () => {
    renderForm()
    fill(/^Tipo de formación/, 'COURSE')
    fill(/^Nombre/, 'Curso\r\nde React')
    fill(/^URL/, 'https://exa\r\nmple.com')
    expect((field(/^Nombre/) as HTMLInputElement).value).toBe('Cursode React')
    submit()
    await listHeading()
    expect(postBody()).toMatchObject({
      name: 'Cursode React',
      url: 'https://example.com',
    })
  })

  it('200 emojis se envían completos aunque los rodeen espacios', async () => {
    renderForm()
    const emojis = String.fromCodePoint(0x1f600).repeat(200)
    fill(/^Nombre/, `  ${emojis}  `)
    fill(/^Tipo de formación/, 'COURSE')
    submit()
    await listHeading()
    expect(postBody().name).toBe(emojis)
  })
})

describe('guardar', () => {
  const created = {
    id: '1',
    name: 'Curso de React',
    type: 'COURSE',
    category: null,
    institution: null,
    url: null,
    // Como en el listado real: una formación nueva no tiene lecciones.
    progress: { totalLessons: 0, completedLessons: 0, percentage: null },
    nextLesson: null,
  }

  it('solo obligatorios: envía null en los opcionales con cabecera JSON', async () => {
    renderForm()
    fillRequired()
    submit()
    await listHeading()
    expect(postBody()).toEqual({
      name: 'Curso de React',
      type: 'COURSE',
      category: null,
      institution: null,
      url: null,
    })
    expect(posts()[0][0]).toBe('http://api.test/formations')
    expect(posts()[0][1].headers).toEqual({
      'Content-Type': 'application/json',
    })
  })

  it('envía los textos recortados', async () => {
    renderForm()
    fill(/^Nombre/, '  Máster  ')
    fill(/^Tipo de formación/, 'MASTERS')
    fill(/^Categoría/, ' IA ')
    fill(/^Institución/, '   ')
    fill(/^URL/, '  HTTPS://example.com/?m=a@b.com  ')
    submit()
    await listHeading()
    expect(postBody()).toEqual({
      name: 'Máster',
      type: 'MASTERS',
      category: 'IA',
      institution: null,
      url: 'HTTPS://example.com/?m=a@b.com',
    })
  })

  it('vuelve al listado con la nueva formación, con el foco en el encabezado y reemplazando el historial', async () => {
    let created_ = false
    fetchMock.mockImplementation((_url: string, init: RequestInit) => {
      if (init.method === 'POST') {
        created_ = true
        return Promise.resolve(json(201, created))
      }
      return Promise.resolve(json(200, created_ ? [created] : []))
    })
    const router = renderForm(false, ['/', '/formations/new'])
    fillRequired()
    submit()

    expect(await screen.findByText('Curso de React')).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Mis formaciones' }),
      ).toHaveFocus(),
    )
    expect(router.state.location.pathname).toBe('/')
    expect(router.state.historyAction).toBe('REPLACE')
    await act(() => router.navigate(-1))
    expect(router.state.location.pathname).not.toBe('/formations/new')
  })

  it('envío en curso: botón deshabilitado, estado «Guardando» con foco y advertencia, y un solo envío', async () => {
    const deferred = deferredPost()
    setup({ post: [deferred.handler] })
    renderForm()
    fillRequired()
    submit()

    const status = await screen.findByRole('status')
    expect(status).toHaveTextContent('Guardando')
    expect(status).toHaveTextContent('puede guardarse igualmente')
    await waitFor(() => expect(status).toHaveFocus())
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()

    // Intro en un campo o un segundo clic no envían otra petición.
    fireEvent.submit(
      screen.getByRole('button', { name: 'Guardar' }).closest('form')!,
    )
    fireEvent.submit(
      screen.getByRole('button', { name: 'Guardar' }).closest('form')!,
    )
    expect(posts()).toHaveLength(1)
    deferred.resolve(json(201, {}))
    await listHeading()
    expect(posts()).toHaveLength(1)
  })

  it('un doble envío en el mismo instante crea una sola petición', async () => {
    const deferred = deferredPost()
    setup({ post: [deferred.handler] })
    renderForm()
    fillRequired()
    const form = screen
      .getByRole('button', { name: 'Guardar' })
      .closest('form')!
    fireEvent.submit(form)
    fireEvent.submit(form)
    expect(posts()).toHaveLength(1)
  })
})

describe('errores al guardar', () => {
  async function failWith(handler: PostHandler) {
    setup({ post: [handler] })
    renderForm()
    fill(/^Nombre/, 'Mi curso')
    fill(/^Tipo de formación/, 'DIPLOMA')
    fill(/^Institución/, 'Nivelia')
    submit()
    return screen.findByRole('alert').catch(() => null)
  }

  const kept = () => {
    expect((field(/^Nombre/) as HTMLInputElement).value).toBe('Mi curso')
    expect((field(/^Tipo de formación/) as HTMLSelectElement).value).toBe(
      'DIPLOMA',
    )
    expect((field(/^Institución/) as HTMLInputElement).value).toBe('Nivelia')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  }

  it('400 de campos: cada uno en el suyo, en español, con foco en el primero y datos conservados', async () => {
    await failWith(() =>
      Promise.resolve(
        json(400, {
          statusCode: 400,
          message: [
            'url must be an absolute http or https URL without credentials',
            'name should not be empty',
          ],
          error: 'Bad Request',
        }),
      ),
    )
    expect(
      await screen.findByText(/^El nombre no es válido/),
    ).toBeInTheDocument()
    expect(field(/^Nombre/)).toHaveAccessibleDescription(
      /^El nombre no es válido/,
    )
    expect(field(/^URL/)).toHaveAccessibleDescription(/^La URL no es válida/)
    await waitFor(() => expect(field(/^Nombre/)).toHaveFocus())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(
      /should not be empty|Bad Request/,
    )
    kept()
  })

  it('400 sin campo reconocible: aviso general con foco', async () => {
    const alert = await failWith(() =>
      Promise.resolve(
        json(400, {
          statusCode: 400,
          message: 'property foo should not exist',
        }),
      ),
    )
    expect(alert).toHaveTextContent('No se pudo guardar la formación')
    await waitFor(() => expect(alert).toHaveFocus())
    expect(alert!.textContent).not.toMatch(/property foo/)
    kept()
  })

  it.each([413, 415])(
    '%i: aviso general y datos conservados',
    async (status) => {
      const alert = await failWith(() =>
        Promise.resolve(
          json(status, { statusCode: status, message: 'texto-tecnico' }),
        ),
      )
      await waitFor(() => expect(alert).toHaveFocus())
      expect(alert!.textContent).not.toMatch(/texto-tecnico/)
      expect(within(alert!).queryByRole('link')).not.toBeInTheDocument()
      kept()
    },
  )

  it('tras un error se puede corregir y reenviar', async () => {
    setup({
      post: [
        () =>
          Promise.resolve(json(400, { message: ['name should not be empty'] })),
      ],
    })
    renderForm()
    fillRequired()
    submit()
    await screen.findByText(/^El nombre no es válido/)
    submit()
    await listHeading()
    expect(posts()).toHaveLength(2)
  })
})

describe('resultado incierto', () => {
  const expectUncertain = async () => {
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(UNCERTAIN_MESSAGE)
    await waitFor(() => expect(alert).toHaveFocus())
    const link = within(alert).getByRole('link', {
      name: /Consultar Mis formaciones/,
    })
    expect(link).toHaveAttribute('href', '/')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect((field(/^Nombre/) as HTMLInputElement).value).toBe('Mi curso')
    expect((field(/^Tipo de formación/) as HTMLSelectElement).value).toBe(
      'DIPLOMA',
    )
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled()
    expect(formHeading()).toBeInTheDocument()
  }

  const fillAndSubmit = () => {
    fill(/^Nombre/, 'Mi curso')
    fill(/^Tipo de formación/, 'DIPLOMA')
    submit()
  }

  it.each([
    ['500', () => Promise.resolve(json(500, { message: 'x' }))],
    [
      '502',
      () => Promise.resolve(new Response('bad gateway', { status: 502 })),
    ],
    ['fallo de red', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])(
    '%s: aviso, campos conservados, sin reenvío automático',
    async (_n, handler) => {
      setup({ post: [handler] })
      renderForm()
      fillAndSubmit()
      await expectUncertain()
      await new Promise((r) => setTimeout(r, 50))
      expect(posts()).toHaveLength(1)
    },
  )

  it('tiempo límite: sin respuesta en 15 s es incierto y no se reenvía', async () => {
    vi.useFakeTimers()
    const deferred = deferredPost()
    setup({ post: [deferred.handler] })
    renderForm()
    fillAndSubmit()
    await act(() => vi.advanceTimersByTimeAsync(14_999))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(1))
    await act(() => vi.advanceTimersByTimeAsync(120_000))
    // `findBy*` espera con temporizadores reales.
    vi.useRealTimers()
    await expectUncertain()
    expect(posts()).toHaveLength(1)
  })

  it('reenviar a mano envía una única petición nueva', async () => {
    setup({ post: [() => Promise.reject(new TypeError('Failed to fetch'))] })
    renderForm()
    fillAndSubmit()
    await expectUncertain()
    submit()
    await listHeading()
    expect(posts()).toHaveLength(2)
  })

  it('un 201 sin cuerpo legible cuenta como creado', async () => {
    setup({
      post: [() => Promise.resolve(new Response('no json', { status: 201 }))],
    })
    renderForm()
    fillAndSubmit()
    await listHeading()
  })
})

describe('salir durante un envío', () => {
  it.each([false, true])(
    'una respuesta 201 tardía no cambia la vista (StrictMode: %s)',
    async (strict) => {
      const deferred = deferredPost()
      setup({ post: [deferred.handler] })
      const router = renderForm(strict)
      fillRequired()
      submit()
      await screen.findByRole('status')

      // Cancelar y el enlace del encabezado siguen disponibles.
      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled()
      fireEvent.click(screen.getByRole('link', { name: 'Nivelia' }))
      await listHeading()
      await act(() => router.navigate('/otra-vista'))
      await waitFor(() =>
        expect(
          screen.getByRole('heading', { name: 'Página no encontrada' }),
        ).toHaveFocus(),
      )

      await act(async () => deferred.resolve(json(201, {})))
      expect(router.state.location.pathname).toBe('/otra-vista')
      await waitFor(() =>
        expect(
          screen.getByRole('heading', { name: 'Página no encontrada' }),
        ).toHaveFocus(),
      )
    },
  )

  it('cancelar con un envío pendiente sale, y la respuesta tardía no redirige', async () => {
    const deferred = deferredPost()
    setup({ post: [deferred.handler] })
    const router = renderForm(false, ['/', '/formations/new'])
    fillRequired()
    submit()
    await screen.findByRole('status')
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await listHeading()
    expect(router.state.historyAction).toBe('PUSH')

    await act(async () => deferred.resolve(json(201, {})))
    expect(router.state.historyAction).toBe('PUSH')
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Mis formaciones' }),
      ).toHaveFocus(),
    )
  })

  it('un fallo tardío no cambia un formulario nuevo', async () => {
    const deferred = deferredPost()
    setup({ post: [deferred.handler] })
    const router = renderForm(false, ['/', '/formations/new'])
    fillRequired()
    submit()
    await screen.findByRole('status')

    await act(() => router.navigate('/'))
    await listHeading()
    await act(() => router.navigate('/formations/new'))
    fill(/^Nombre/, 'Formulario nuevo')
    field(/^Nombre/).focus()

    await act(async () => deferred.resolve(json(500, { message: 'x' })))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect((field(/^Nombre/) as HTMLInputElement).value).toBe(
      'Formulario nuevo',
    )
    await waitFor(() => expect(field(/^Nombre/)).toHaveFocus())
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled()
  })

  it('un fallo de red tardío tras salir no cambia nada', async () => {
    const deferred = deferredPost()
    setup({ post: [deferred.handler] })
    const router = renderForm()
    fillRequired()
    submit()
    await screen.findByRole('status')
    await act(() => router.navigate('/otra-vista'))
    await act(async () => deferred.reject(new TypeError('Failed to fetch')))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Página no encontrada' }),
      ).toHaveFocus(),
    )
  })
})
