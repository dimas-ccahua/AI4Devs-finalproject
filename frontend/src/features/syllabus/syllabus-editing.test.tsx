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
  type FakeApi,
  type FakeFormation,
} from '@/test/syllabus-fake-api'

// Tres bloques: el primero con tres lecciones, el segundo con una y el tercero
// sin lecciones.
const data = (): FakeFormation => ({
  id: 'f1',
  name: 'AI4Devs',
  blocks: [
    {
      id: 'b1',
      title: 'Módulo 1',
      lessons: [
        { id: 'l1', title: 'Lección A', description: 'Detalle A' },
        { id: 'l2', title: 'Lección B', description: null },
        { id: 'l3', title: 'Lección C', description: null },
      ],
    },
    {
      id: 'b2',
      title: 'Módulo 2',
      lessons: [{ id: 'l4', title: 'Lección D', description: null }],
    },
    { id: 'b3', title: 'Módulo 3', lessons: [] },
  ],
})
const empty: FakeFormation = { id: 'f1', name: 'AI4Devs', blocks: [] }

let api: FakeApi

async function open(model: FakeFormation = data()) {
  api = createFakeApi(model)
  vi.stubGlobal('fetch', api.fetch)
  const router = createMemoryRouter(routes, {
    initialEntries: ['/formations/f1'],
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1, name: 'AI4Devs' })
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
const blockTitles = () =>
  screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
const blockItem = (title: string) =>
  screen.getByRole('heading', { level: 3, name: title }).closest('li')!
const lessonTitles = (block: string) =>
  within(blockItem(block))
    .queryAllByRole('listitem')
    .map((li) => li.querySelector('p')?.textContent)
const button = (name: string) => screen.getByRole('button', { name })
const click = (name: string) => fireEvent.click(button(name))
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const save = () => click('Guardar')

// Espera a que la operación termine y se vuelva a mostrar el detalle.
const idle = () =>
  waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument())

describe('alta de bloques', () => {
  it('desde el estado vacío: abre el formulario con el foco en el título', async () => {
    await open(empty)

    click('Añadir bloque')

    expect(
      screen.getByRole('form', { name: 'Añadir bloque' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Título del bloque')).toHaveFocus()
    expect(
      screen.queryByRole('button', { name: 'Añadir bloque' }),
    ).not.toBeInTheDocument()
  })

  it('crea el bloque, lo muestra y el estado vacío desaparece', async () => {
    await open(empty)
    click('Añadir bloque')
    type('Título del bloque', '  Módulo 1  ')

    save()

    await screen.findByRole('heading', { level: 3, name: 'Módulo 1' })
    expect(api.writes()).toEqual([
      {
        method: 'POST',
        path: '/formations/f1/blocks',
        body: { title: 'Módulo 1' },
      },
    ])
    expect(
      screen.queryByText(/todavía no tiene bloques/),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    // El detalle se vuelve a pedir: lo que se ve es lo que confirmó la API.
    expect(api.gets()).toHaveLength(2)
  })

  it('con temario previo, el bloque nuevo aparece el último', async () => {
    await open()
    click('Añadir bloque')
    type('Título del bloque', 'Módulo 4')

    save()

    await screen.findByRole('heading', { level: 3, name: 'Módulo 4' })
    expect(blockTitles()).toEqual([
      'Módulo 1',
      'Módulo 2',
      'Módulo 3',
      'Módulo 4',
    ])
  })

  it('tras guardar, el foco vuelve a «Añadir bloque»', async () => {
    await open()
    click('Añadir bloque')
    type('Título del bloque', 'Módulo 4')

    save()

    await screen.findByRole('heading', { level: 3, name: 'Módulo 4' })
    await waitFor(() => expect(button('Añadir bloque')).toHaveFocus())
  })

  it.each(['', '   ', '\t'])(
    'un título %j no envía ninguna petición',
    async (value) => {
      await open(empty)
      click('Añadir bloque')
      type('Título del bloque', value)

      save()

      const input = screen.getByLabelText('Título del bloque')
      expect(
        await screen.findByText('El título es obligatorio.'),
      ).toBeInTheDocument()
      expect(api.writes()).toHaveLength(0)
      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(input).toHaveAccessibleDescription('El título es obligatorio.')
      await waitFor(() => expect(input).toHaveFocus())
    },
  )

  it('acepta 200 emojis y rechaza 201 caracteres', async () => {
    await open(empty)
    click('Añadir bloque')

    type('Título del bloque', 'a'.repeat(201))
    save()
    expect(await screen.findByText(/hasta 200 caracteres/)).toBeInTheDocument()
    expect(api.writes()).toHaveLength(0)

    type('Título del bloque', '😀'.repeat(200))
    save()
    await screen.findByRole('heading', { level: 3 })
    expect(api.writes()).toHaveLength(1)
    expect([
      ...String((api.writes()[0].body as { title: string }).title),
    ]).toHaveLength(200)
  })

  it('al corregir el título el error desaparece y se puede guardar', async () => {
    await open(empty)
    click('Añadir bloque')
    save()
    expect(
      await screen.findByText('El título es obligatorio.'),
    ).toBeInTheDocument()

    type('Título del bloque', 'Módulo 1')

    expect(
      screen.queryByText('El título es obligatorio.'),
    ).not.toBeInTheDocument()
    save()
    await screen.findByRole('heading', { level: 3, name: 'Módulo 1' })
  })

  it('un 400 de la API sobre el título se muestra junto al campo y conserva lo escrito', async () => {
    await open(empty)
    api.failNext('POST', /blocks$/, failure(400, ['title should not be empty']))
    click('Añadir bloque')
    type('Título del bloque', 'Módulo 1')

    save()

    const error = await screen.findByText(/El título no es válido/)
    const input = screen.getByLabelText('Título del bloque')
    expect(input).toHaveAccessibleDescription(error.textContent!)
    expect(input).toHaveValue('Módulo 1')
    expect(input).toHaveFocus()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/should not be empty/)
  })

  it('cancelar no envía nada y devuelve el foco', async () => {
    await open()
    click('Añadir bloque')
    type('Título del bloque', 'Borrador')

    click('Cancelar')

    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(api.writes()).toHaveLength(0)
    expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 2', 'Módulo 3'])
    expect(button('Añadir bloque')).toHaveFocus()
  })

  it('el bloque sigue ahí tras recargar la página', async () => {
    await open(empty)
    click('Añadir bloque')
    type('Título del bloque', 'Módulo 1')
    save()
    await screen.findByRole('heading', { level: 3, name: 'Módulo 1' })
    document.body.innerHTML = ''

    const router = createMemoryRouter(routes, {
      initialEntries: ['/formations/f1'],
    })
    render(<RouterProvider router={router} />)

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Módulo 1' }),
    ).toBeInTheDocument()
  })

  it('solo hay un formulario abierto: abrir otro cierra el anterior', async () => {
    await open()
    click('Añadir bloque')
    expect(screen.getAllByRole('form')).toHaveLength(1)

    click('Añadir lección a «Módulo 1»')

    expect(screen.getAllByRole('form')).toHaveLength(1)
    expect(
      screen.getByRole('form', { name: 'Añadir lección' }),
    ).toBeInTheDocument()
  })
})

describe('alta de lecciones', () => {
  it('abre el formulario en su bloque con el foco en el título', async () => {
    await open()

    click('Añadir lección a «Módulo 2»')

    const form = screen.getByRole('form', { name: 'Añadir lección' })
    expect(within(blockItem('Módulo 2')).getByRole('form')).toBe(form)
    expect(screen.getByLabelText('Título de la lección')).toHaveFocus()
    expect(
      screen.getByLabelText(/Descripción de la lección/),
    ).toBeInTheDocument()
  })

  it('crea una lección con título y descripción, al final de su bloque', async () => {
    await open()
    click('Añadir lección a «Módulo 1»')
    type('Título de la lección', ' Lección E ')
    type(
      /Descripción de la lección/ as unknown as string,
      ' Subtítulo 1\nSubtítulo 2 ',
    )

    save()

    await waitFor(() => expect(lessonTitles('Módulo 1')).toHaveLength(4))
    expect(lessonTitles('Módulo 1')).toEqual([
      'Lección A',
      'Lección B',
      'Lección C',
      'Lección E',
    ])
    expect(api.writes()[0]).toEqual({
      method: 'POST',
      path: '/blocks/b1/lessons',
      body: { title: 'Lección E', description: 'Subtítulo 1\nSubtítulo 2' },
    })
    expect(lessonTitles('Módulo 2')).toEqual(['Lección D'])
  })

  it('sin descripción envía null', async () => {
    await open()
    click('Añadir lección a «Módulo 3»')
    type('Título de la lección', 'Primera')

    save()

    await waitFor(() => expect(lessonTitles('Módulo 3')).toEqual(['Primera']))
    expect(api.writes()[0].body).toEqual({
      title: 'Primera',
      description: null,
    })
  })

  it('tras guardar, el foco vuelve a «Añadir lección» de su bloque', async () => {
    await open()
    click('Añadir lección a «Módulo 3»')
    type('Título de la lección', 'Primera')

    save()

    await waitFor(() => expect(lessonTitles('Módulo 3')).toEqual(['Primera']))
    await waitFor(() =>
      expect(button('Añadir lección a «Módulo 3»')).toHaveFocus(),
    )
  })

  it('un título vacío no envía nada y señala el campo', async () => {
    await open()
    click('Añadir lección a «Módulo 1»')

    save()

    const input = screen.getByLabelText('Título de la lección')
    expect(
      await screen.findByText('El título es obligatorio.'),
    ).toBeInTheDocument()
    expect(api.writes()).toHaveLength(0)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    await waitFor(() => expect(input).toHaveFocus())
  })

  it('una descripción con U+0000 no envía nada y señala la descripción', async () => {
    await open()
    click('Añadir lección a «Módulo 1»')
    type('Título de la lección', 'Lección E')
    fireEvent.change(screen.getByLabelText(/Descripción de la lección/), {
      target: { value: `a${String.fromCharCode(0)}b` },
    })

    save()

    expect(await screen.findByText(/caracteres no válidos/)).toBeInTheDocument()
    expect(api.writes()).toHaveLength(0)
    expect(screen.getByLabelText(/Descripción de la lección/)).toHaveFocus()
  })

  it('con título y descripción no válidos, muestra ambos errores y enfoca el título', async () => {
    await open()
    click('Añadir lección a «Módulo 1»')
    fireEvent.change(screen.getByLabelText(/Descripción de la lección/), {
      target: { value: `a${String.fromCharCode(0xd800)}` },
    })

    save()

    expect(
      await screen.findByText('El título es obligatorio.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/La descripción contiene/)).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByLabelText('Título de la lección')).toHaveFocus(),
    )
  })

  it('un 400 de la API sobre el título o la descripción se muestra junto al campo', async () => {
    await open()
    api.failNext(
      'POST',
      /lessons$/,
      failure(400, [
        'title should not be empty',
        'description must be a string',
      ]),
    )
    click('Añadir lección a «Módulo 1»')
    type('Título de la lección', 'Lección E')

    save()

    expect(
      await screen.findByText(/El título no es válido/),
    ).toBeInTheDocument()
    expect(screen.getByText('La descripción no es válida.')).toBeInTheDocument()
    expect(screen.getByLabelText('Título de la lección')).toHaveValue(
      'Lección E',
    )
  })

  it('cancelar no envía nada', async () => {
    await open()
    click('Añadir lección a «Módulo 1»')
    type('Título de la lección', 'Borrador')

    click('Cancelar')

    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(api.writes()).toHaveLength(0)
    expect(button('Añadir lección a «Módulo 1»')).toHaveFocus()
  })
})

describe('edición', () => {
  it('cambia el título de un bloque, sin moverlo ni tocar sus lecciones', async () => {
    await open()
    click('Editar bloque «Módulo 2»')
    expect(screen.getByLabelText('Título del bloque')).toHaveValue('Módulo 2')
    expect(screen.getByLabelText('Título del bloque')).toHaveFocus()
    type('Título del bloque', '  Segundo módulo  ')

    save()

    await screen.findByRole('heading', { level: 3, name: 'Segundo módulo' })
    expect(api.writes()).toEqual([
      {
        method: 'PATCH',
        path: '/blocks/b2',
        body: { title: 'Segundo módulo' },
      },
    ])
    expect(blockTitles()).toEqual(['Módulo 1', 'Segundo módulo', 'Módulo 3'])
    expect(lessonTitles('Segundo módulo')).toEqual(['Lección D'])
    await waitFor(() =>
      expect(button('Editar bloque «Segundo módulo»')).toHaveFocus(),
    )
  })

  it('cambia el título y la descripción de una lección en el mismo lugar', async () => {
    await open()
    click('Editar lección «Lección B»')
    expect(screen.getByLabelText('Título de la lección')).toHaveValue(
      'Lección B',
    )
    expect(screen.getByLabelText(/Descripción de la lección/)).toHaveValue('')
    type('Título de la lección', 'Lección B bis')
    fireEvent.change(screen.getByLabelText(/Descripción de la lección/), {
      target: { value: ' Nueva\ndescripción ' },
    })

    save()

    await waitFor(() =>
      expect(lessonTitles('Módulo 1')).toContain('Lección B bis'),
    )
    expect(lessonTitles('Módulo 1')).toEqual([
      'Lección A',
      'Lección B bis',
      'Lección C',
    ])
    expect(api.writes()[0]).toEqual({
      method: 'PATCH',
      path: '/lessons/l2',
      body: { title: 'Lección B bis', description: 'Nueva\ndescripción' },
    })
    expect(screen.getByText(/Nueva/).textContent).toBe('Nueva\ndescripción')
  })

  it('vaciar la descripción la borra: la lección se muestra sin descripción', async () => {
    await open()
    click('Editar lección «Lección A»')
    expect(screen.getByLabelText(/Descripción de la lección/)).toHaveValue(
      'Detalle A',
    )
    fireEvent.change(screen.getByLabelText(/Descripción de la lección/), {
      target: { value: '   ' },
    })

    save()

    await waitFor(() =>
      expect(screen.queryByText('Detalle A')).not.toBeInTheDocument(),
    )
    expect(api.writes()[0].body).toEqual({
      title: 'Lección A',
      description: null,
    })
    expect(blockItem('Módulo 1').textContent).not.toMatch(/null/)
  })

  it('cancelar la edición no cambia nada ni envía nada', async () => {
    await open()
    click('Editar lección «Lección A»')
    type('Título de la lección', 'Otro')

    click('Cancelar')

    expect(api.writes()).toHaveLength(0)
    expect(lessonTitles('Módulo 1')[0]).toBe('Lección A')
    expect(button('Editar lección «Lección A»')).toHaveFocus()
  })

  it('un título vacío al editar no envía nada', async () => {
    await open()
    click('Editar bloque «Módulo 1»')
    type('Título del bloque', '   ')

    save()

    expect(
      await screen.findByText('El título es obligatorio.'),
    ).toBeInTheDocument()
    expect(api.writes()).toHaveLength(0)
    expect(api.model.blocks[0].title).toBe('Módulo 1')
    expect(
      screen.getByRole('form', { name: 'Editar bloque' }),
    ).toBeInTheDocument()
  })

  it('un 400 de la API al editar se muestra junto al campo y conserva lo escrito', async () => {
    await open()
    api.failNext(
      'PATCH',
      /\/blocks\/b1$/,
      failure(400, ['title should not be empty']),
    )
    click('Editar bloque «Módulo 1»')
    type('Título del bloque', 'Nuevo')

    save()

    expect(
      await screen.findByText(/El título no es válido/),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Título del bloque')).toHaveValue('Nuevo')
  })

  it('el orden es el mismo tras guardar', async () => {
    await open()
    click('Editar lección «Lección C»')
    type('Título de la lección', 'Lección C bis')
    save()

    await waitFor(() =>
      expect(lessonTitles('Módulo 1')).toContain('Lección C bis'),
    )
    expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 2', 'Módulo 3'])
    expect(lessonTitles('Módulo 1')).toEqual([
      'Lección A',
      'Lección B',
      'Lección C bis',
    ])
  })
})

describe('subir y bajar', () => {
  it('sube un bloque una posición', async () => {
    await open()

    click('Subir bloque «Módulo 3»')

    await waitFor(() =>
      expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 3', 'Módulo 2']),
    )
    expect(api.writes()).toEqual([
      { method: 'POST', path: '/blocks/b3/move', body: { direction: 'UP' } },
    ])
  })

  it('baja una lección dentro de su bloque', async () => {
    await open()

    click('Bajar lección «Lección A»')

    await waitFor(() =>
      expect(lessonTitles('Módulo 1')).toEqual([
        'Lección B',
        'Lección A',
        'Lección C',
      ]),
    )
    expect(api.writes()).toEqual([
      { method: 'POST', path: '/lessons/l1/move', body: { direction: 'DOWN' } },
    ])
    expect(lessonTitles('Módulo 2')).toEqual(['Lección D'])
  })

  it('el primer elemento no puede subir ni el último bajar', async () => {
    await open()

    expect(button('Subir bloque «Módulo 1»')).toBeDisabled()
    expect(button('Bajar bloque «Módulo 1»')).toBeEnabled()
    expect(button('Subir bloque «Módulo 3»')).toBeEnabled()
    expect(button('Bajar bloque «Módulo 3»')).toBeDisabled()
    expect(button('Subir lección «Lección A»')).toBeDisabled()
    expect(button('Bajar lección «Lección C»')).toBeDisabled()
    expect(button('Subir lección «Lección C»')).toBeEnabled()
  })

  it('un solo elemento no tiene ni Subir ni Bajar disponibles', async () => {
    await open()

    expect(button('Subir lección «Lección D»')).toBeDisabled()
    expect(button('Bajar lección «Lección D»')).toBeDisabled()
    expect(api.writes()).toHaveLength(0)
  })

  it('un bloque único tampoco puede moverse', async () => {
    await open({
      id: 'f1',
      name: 'AI4Devs',
      blocks: [{ id: 'b1', title: 'Solo', lessons: [] }],
    })

    expect(button('Subir bloque «Solo»')).toBeDisabled()
    expect(button('Bajar bloque «Solo»')).toBeDisabled()
  })

  it('un botón no disponible no envía nada al pulsarlo', async () => {
    await open()

    click('Subir bloque «Módulo 1»')

    expect(api.writes()).toHaveLength(0)
  })

  it('no hay ninguna acción para pasar una lección a otro bloque', async () => {
    await open()

    expect(
      screen.queryByRole('button', {
        name: /mover|trasladar|cambiar de bloque/i,
      }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    const actions = within(blockItem('Módulo 1'))
      .getAllByRole('button')
      .map((b) => b.textContent)
    // Además de las acciones de siempre, una lección solo se marca o desmarca
    // (HU-03); ninguna otra acción cambia su bloque.
    expect(new Set(actions)).toEqual(
      new Set([
        'Subir',
        'Bajar',
        'Editar',
        'Eliminar',
        'Añadir lección',
        // El control de marcado de cada lección (texto visible).
        'Completada',
      ]),
    )
  })

  it('con una operación en curso, solo un clic surte efecto y los botones usan aria-disabled', async () => {
    await open()
    const release = api.holdNext('POST', /\/blocks\/b3\/move$/)

    click('Subir bloque «Módulo 3»')
    click('Subir bloque «Módulo 3»')
    click('Bajar bloque «Módulo 1»')

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Guardando cambios',
    )
    expect(api.writes()).toHaveLength(1)
    expect(button('Subir bloque «Módulo 3»')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(button('Bajar bloque «Módulo 1»')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 2', 'Módulo 3'])

    release()
    await waitFor(() =>
      expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 3', 'Módulo 2']),
    )
    await idle()
    expect(api.writes()).toHaveLength(1)
    expect(button('Subir bloque «Módulo 3»')).not.toHaveAttribute(
      'aria-disabled',
    )
  })

  it('mientras se espera, el foco no se pierde', async () => {
    await open()
    const release = api.holdNext('POST', /\/blocks\/b2\/move$/)
    const up = button('Subir bloque «Módulo 2»')
    up.focus()

    click('Subir bloque «Módulo 2»')
    await screen.findByRole('status')

    expect(up).toHaveFocus()
    release()
    await idle()
  })

  it('tras mover, el foco sigue en el mismo botón si continúa disponible', async () => {
    await open()

    click('Bajar bloque «Módulo 1»')

    await waitFor(() =>
      expect(blockTitles()).toEqual(['Módulo 2', 'Módulo 1', 'Módulo 3']),
    )
    await waitFor(() => expect(button('Bajar bloque «Módulo 1»')).toHaveFocus())
  })

  it('si el botón deja de estar disponible, el foco pasa al contrario del mismo elemento', async () => {
    await open()

    click('Subir bloque «Módulo 2»')

    await waitFor(() =>
      expect(blockTitles()).toEqual(['Módulo 2', 'Módulo 1', 'Módulo 3']),
    )
    expect(button('Subir bloque «Módulo 2»')).toBeDisabled()
    await waitFor(() => expect(button('Bajar bloque «Módulo 2»')).toHaveFocus())
  })

  it('lo mismo con las lecciones', async () => {
    await open()

    click('Bajar lección «Lección B»')

    await waitFor(() =>
      expect(lessonTitles('Módulo 1')).toEqual([
        'Lección A',
        'Lección C',
        'Lección B',
      ]),
    )
    expect(button('Bajar lección «Lección B»')).toBeDisabled()
    await waitFor(() =>
      expect(button('Subir lección «Lección B»')).toHaveFocus(),
    )
  })

  it('varias subidas seguidas llevan un bloque al principio', async () => {
    await open()

    click('Subir bloque «Módulo 3»')
    await waitFor(() => expect(blockTitles()[1]).toBe('Módulo 3'))
    await idle()
    click('Subir bloque «Módulo 3»')
    await waitFor(() =>
      expect(blockTitles()).toEqual(['Módulo 3', 'Módulo 1', 'Módulo 2']),
    )
    await idle()

    expect(button('Subir bloque «Módulo 3»')).toBeDisabled()
  })
})

describe('eliminación', () => {
  it('pide confirmación antes de eliminar un bloque y avisa de sus lecciones', async () => {
    await open()

    click('Eliminar bloque «Módulo 1»')

    const confirmation = within(blockItem('Módulo 1')).getByRole('group')
    expect(confirmation).toHaveTextContent(
      'Se eliminará el bloque «Módulo 1» y todas sus lecciones',
    )
    expect(button('Cancelar')).toHaveFocus()
    expect(api.writes()).toHaveLength(0)
    expect(blockTitles()).toContain('Módulo 1')
  })

  it('al confirmar se elimina el bloque con sus lecciones y no cambian los demás', async () => {
    await open()
    click('Eliminar bloque «Módulo 1»')

    click('Confirmar eliminación')

    await waitFor(() => expect(blockTitles()).toEqual(['Módulo 2', 'Módulo 3']))
    expect(api.writes()).toEqual([
      { method: 'DELETE', path: '/blocks/b1', body: undefined },
    ])
    expect(screen.queryByText('Lección A')).not.toBeInTheDocument()
    expect(lessonTitles('Módulo 2')).toEqual(['Lección D'])
    // D8: el foco va al encabezado de la sección que contenía el bloque, es
    // decir, el nombre de la formación.
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'AI4Devs' }),
      ).toHaveFocus(),
    )
  })

  it('cancelar no cambia nada y devuelve el foco al botón', async () => {
    await open()
    click('Eliminar bloque «Módulo 1»')

    click('Cancelar')

    expect(api.writes()).toHaveLength(0)
    expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 2', 'Módulo 3'])
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(button('Eliminar bloque «Módulo 1»')).toHaveFocus()
  })

  it('pide confirmación antes de eliminar una lección', async () => {
    await open()

    click('Eliminar lección «Lección B»')

    expect(within(blockItem('Módulo 1')).getByRole('group')).toHaveTextContent(
      'Se eliminará la lección «Lección B»',
    )
    expect(document.body.textContent).not.toMatch(/todas sus lecciones/)
    expect(api.writes()).toHaveLength(0)
  })

  it('al confirmar se elimina solo esa lección', async () => {
    await open()
    click('Eliminar lección «Lección B»')

    click('Confirmar eliminación')

    await waitFor(() =>
      expect(lessonTitles('Módulo 1')).toEqual(['Lección A', 'Lección C']),
    )
    // D8: el foco va al encabezado de la sección que contenía la lección.
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 3, name: 'Módulo 1' }),
      ).toHaveFocus(),
    )
    expect(api.writes()).toEqual([
      { method: 'DELETE', path: '/lessons/l2', body: undefined },
    ])
    expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 2', 'Módulo 3'])
    expect(lessonTitles('Módulo 2')).toEqual(['Lección D'])
  })

  it('cancelar la eliminación de una lección no cambia nada', async () => {
    await open()
    click('Eliminar lección «Lección B»')

    click('Cancelar')

    expect(api.writes()).toHaveLength(0)
    expect(lessonTitles('Módulo 1')).toHaveLength(3)
    expect(button('Eliminar lección «Lección B»')).toHaveFocus()
  })

  it('la última lección deja el bloque, sin lecciones', async () => {
    await open()
    click('Eliminar lección «Lección D»')

    click('Confirmar eliminación')

    await waitFor(() => expect(lessonTitles('Módulo 2')).toEqual([]))
    expect(blockTitles()).toContain('Módulo 2')
    expect(
      within(blockItem('Módulo 2')).queryByRole('list'),
    ).not.toBeInTheDocument()
    expect(button('Añadir lección a «Módulo 2»')).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 3, name: 'Módulo 2' }),
      ).toHaveFocus(),
    )
  })

  it('el último bloque vuelve a mostrar el estado vacío con «Añadir bloque»', async () => {
    await open({
      id: 'f1',
      name: 'AI4Devs',
      blocks: [{ id: 'b1', title: 'Único', lessons: [] }],
    })
    click('Eliminar bloque «Único»')

    click('Confirmar eliminación')

    expect(
      await screen.findByText(/todavía no tiene bloques/),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('button', { name: 'Añadir bloque' }),
    ).toHaveLength(1)
  })

  it('solo hay una confirmación abierta a la vez', async () => {
    await open()
    click('Eliminar bloque «Módulo 1»')

    click('Eliminar lección «Lección D»')

    expect(screen.getAllByRole('group')).toHaveLength(1)
    expect(screen.getByRole('group')).toHaveTextContent('Lección D')
  })
})

describe('una operación pendiente y los demás formularios', () => {
  const pendingAdd = async () => {
    const release = api.holdNext('POST', /\/formations\/f1\/blocks$/)
    click('Añadir bloque')
    type('Título del bloque', 'Módulo 4')
    save()
    await screen.findByRole('status')
    return release
  }

  it('con un guardado pendiente, abrir otro formulario se ignora y nada se pierde', async () => {
    await open()
    const release = await pendingAdd()

    // Todos los controles que abren algo quedan sin efecto (aria-disabled).
    for (const name of [
      'Editar bloque «Módulo 2»',
      'Editar lección «Lección A»',
      'Eliminar bloque «Módulo 1»',
      'Eliminar lección «Lección B»',
      'Añadir lección a «Módulo 3»',
    ]) {
      expect(button(name)).toHaveAttribute('aria-disabled', 'true')
      click(name)
    }

    // Sigue abierto solo el formulario que se está guardando, con lo escrito.
    expect(screen.getAllByRole('form')).toHaveLength(1)
    expect(screen.getByLabelText('Título del bloque')).toHaveValue('Módulo 4')
    expect(screen.queryByRole('group')).not.toBeInTheDocument()

    release()
    await screen.findByRole('heading', { level: 3, name: 'Módulo 4' })
    await idle()

    // Una vez terminado el guardado, los controles vuelven a funcionar.
    expect(api.writes()).toHaveLength(1)
    expect(button('Editar bloque «Módulo 2»')).not.toHaveAttribute(
      'aria-disabled',
    )
    click('Editar bloque «Módulo 2»')
    expect(screen.getByLabelText('Título del bloque')).toHaveValue('Módulo 2')
  })

  it('terminar el guardado no cierra ni vacía un formulario abierto después', async () => {
    await open()
    const release = await pendingAdd()
    // El usuario cancela el formulario que se está guardando.
    click('Cancelar')
    expect(screen.queryByRole('form')).not.toBeInTheDocument()

    // Con el guardado todavía pendiente, ningún formulario puede abrirse.
    click('Editar bloque «Módulo 2»')
    expect(screen.queryByRole('form')).not.toBeInTheDocument()

    // Al terminar, no roba el foco ni abre ni cierra nada.
    const elsewhere = button('Subir bloque «Módulo 3»')
    elsewhere.focus()
    release()
    await screen.findByRole('heading', { level: 3, name: 'Módulo 4' })
    await idle()

    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(elsewhere).toHaveFocus()
  })

  it('con un movimiento pendiente, abrir un formulario también se ignora', async () => {
    await open()
    const release = api.holdNext('POST', /\/blocks\/b3\/move$/)

    click('Subir bloque «Módulo 3»')
    await screen.findByRole('status')
    click('Editar bloque «Módulo 1»')
    click('Añadir bloque')

    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    release()
    await waitFor(() =>
      expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 3', 'Módulo 2']),
    )
    await idle()
    expect(api.writes()).toHaveLength(1)
  })

  it('un guardado que falla deja el formulario abierto con lo escrito', async () => {
    await open()
    api.failNext('POST', /blocks$/, failure(500))
    click('Añadir bloque')
    type('Título del bloque', 'Módulo 4')

    save()

    await screen.findByRole('alert')
    expect(screen.getByLabelText('Título del bloque')).toHaveValue('Módulo 4')
    expect(screen.getAllByRole('form')).toHaveLength(1)
  })
})

describe('errores de las operaciones', () => {
  it('un fallo al añadir conserva lo escrito, avisa y no reenvía nada', async () => {
    await open()
    api.failNext('POST', /blocks$/, failure(500))
    click('Añadir bloque')
    type('Título del bloque', 'Módulo 4')

    save()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('No sabemos si el cambio se guardó')
    await waitFor(() => expect(alert).toHaveFocus())
    expect(alert.textContent).not.toMatch(/500|statusCode/)
    expect(screen.getByLabelText('Título del bloque')).toHaveValue('Módulo 4')
    expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 2', 'Módulo 3'])
    expect(api.writes()).toHaveLength(1)
    expect(api.gets()).toHaveLength(1)
  })

  it('tras un resultado incierto, «Volver a cargar el temario» pide el detalle sin reenviar', async () => {
    await open()
    api.failNext('POST', /blocks$/, 'network')
    click('Añadir bloque')
    type('Título del bloque', 'Módulo 4')
    save()
    await screen.findByRole('alert')

    click('Volver a cargar el temario')

    await waitFor(() => expect(api.gets()).toHaveLength(2))
    expect(api.writes()).toHaveLength(1)
    await waitFor(() =>
      expect(screen.queryByRole('alert')).not.toBeInTheDocument(),
    )
  })

  it('un fallo al editar conserva lo escrito y el detalle anterior', async () => {
    await open()
    api.failNext('PATCH', /\/lessons\/l1$/, failure(503))
    click('Editar lección «Lección A»')
    type('Título de la lección', 'Cambiada')

    save()

    expect(await screen.findByRole('alert')).toHaveTextContent('No sabemos si')
    expect(screen.getByLabelText('Título de la lección')).toHaveValue(
      'Cambiada',
    )
    expect(api.model.blocks[0].lessons[0].title).toBe('Lección A')
    expect(api.writes()).toHaveLength(1)
  })

  it('un fallo al mover no cambia el orden mostrado', async () => {
    await open()
    api.failNext('POST', /\/blocks\/b2\/move$/, failure(500))

    click('Subir bloque «Módulo 2»')

    expect(await screen.findByRole('alert')).toHaveTextContent('No sabemos si')
    expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 2', 'Módulo 3'])
    expect(api.writes()).toHaveLength(1)
    expect(api.gets()).toHaveLength(1)
  })

  it('un fallo al eliminar no cambia nada y deja la confirmación abierta', async () => {
    await open()
    api.failNext('DELETE', /\/blocks\/b1$/, 'network')
    click('Eliminar bloque «Módulo 1»')

    click('Confirmar eliminación')

    expect(await screen.findByRole('alert')).toHaveTextContent('No sabemos si')
    expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 2', 'Módulo 3'])
    expect(screen.getByRole('group')).toBeInTheDocument()
    expect(api.writes()).toHaveLength(1)
  })

  it('un 404 avisa y vuelve a cargar el detalle', async () => {
    await open()
    // El bloque lo borró otra pestaña: la API ya no lo conoce.
    api.model.blocks.splice(1, 1)

    click('Subir bloque «Módulo 2»')

    expect(await screen.findByRole('alert')).toHaveTextContent('ya no existe')
    await waitFor(() => expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 3']))
    expect(api.gets()).toHaveLength(2)
    expect(
      screen.queryByRole('button', { name: 'Volver a cargar el temario' }),
    ).not.toBeInTheDocument()
  })

  it('un 409 al mover avisa de que el temario había cambiado y lo recarga', async () => {
    await open()
    // Otra pestaña ya movió «Módulo 3»: ahora el último es «Módulo 2».
    api.model.blocks.reverse()

    click('Bajar bloque «Módulo 1»')

    expect(await screen.findByRole('alert')).toHaveTextContent('había cambiado')
    await waitFor(() =>
      expect(blockTitles()).toEqual(['Módulo 3', 'Módulo 2', 'Módulo 1']),
    )
    expect(api.gets()).toHaveLength(2)
  })

  it('un 404 mientras hay un formulario abierto sobre ese elemento lo cierra', async () => {
    await open()
    click('Editar bloque «Módulo 2»')
    type('Título del bloque', 'Nuevo')
    api.model.blocks.splice(1, 1)

    save()

    await screen.findByRole('alert')
    await waitFor(() => expect(blockTitles()).toEqual(['Módulo 1', 'Módulo 3']))
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })

  it('un 400 sin campo reconocible va al aviso general', async () => {
    await open()
    api.failNext(
      'POST',
      /blocks$/,
      failure(400, ['property x should not exist']),
    )
    click('Añadir bloque')
    type('Título del bloque', 'Módulo 4')

    save()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo guardar el cambio',
    )
    expect(screen.getByLabelText('Título del bloque')).toHaveValue('Módulo 4')
  })

  it('tras un fallo se puede reintentar y funciona', async () => {
    await open()
    api.failNext('POST', /blocks$/, failure(500))
    click('Añadir bloque')
    type('Título del bloque', 'Módulo 4')
    save()
    await screen.findByRole('alert')

    save()

    await screen.findByRole('heading', { level: 3, name: 'Módulo 4' })
    expect(api.writes()).toHaveLength(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('el aviso desaparece al empezar otra operación', async () => {
    await open()
    api.failNext('POST', /\/blocks\/b2\/move$/, failure(500))
    click('Subir bloque «Módulo 2»')
    await screen.findByRole('alert')

    click('Bajar bloque «Módulo 1»')

    await waitFor(() =>
      expect(screen.queryByRole('alert')).not.toBeInTheDocument(),
    )
  })
})

describe('dos niveles', () => {
  it('ninguna acción permite anidar bloques ni lecciones', async () => {
    await open()

    // «Añadir bloque» solo existe fuera de los bloques; «Añadir lección» solo
    // una vez por bloque y nunca dentro de una lección.
    for (const block of ['Módulo 1', 'Módulo 2', 'Módulo 3']) {
      const item = blockItem(block)
      expect(
        within(item).queryByRole('button', { name: /Añadir bloque/ }),
      ).not.toBeInTheDocument()
      expect(
        within(item).getAllByRole('button', { name: /Añadir lección/ }),
      ).toHaveLength(1)
    }
    for (const lesson of within(blockItem('Módulo 1')).getAllByRole(
      'listitem',
    )) {
      expect(
        within(lesson).queryByRole('button', { name: /Añadir/ }),
      ).not.toBeInTheDocument()
      expect(within(lesson).queryByRole('list')).not.toBeInTheDocument()
    }
    expect(
      screen.getAllByRole('button', { name: 'Añadir bloque' }),
    ).toHaveLength(1)
  })

  it('los subtítulos van en la descripción de la lección, en varias líneas', async () => {
    await open()
    click('Añadir lección a «Módulo 3»')
    type('Título de la lección', 'Con subtítulos')
    fireEvent.change(screen.getByLabelText(/Descripción de la lección/), {
      target: { value: 'Subtítulo 1\nSubtítulo 2' },
    })

    save()

    await waitFor(() =>
      expect(lessonTitles('Módulo 3')).toEqual(['Con subtítulos']),
    )
    expect(screen.getByText(/Subtítulo 1/).textContent).toBe(
      'Subtítulo 1\nSubtítulo 2',
    )
    expect(within(blockItem('Módulo 3')).getAllByRole('listitem')).toHaveLength(
      1,
    )
  })
})
