import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test'

// Temario de una formación (HU-02) contra el backend de pruebas real (3002,
// base `DATABASE_URL_TEST`) y Vite (5174). Cada prueba crea su propia
// formación con un nombre único, por la API, y no borra datos de otras.
const API = 'http://localhost:3002'
const unique = (prefix: string) =>
  `${prefix} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

async function post<T>(
  request: APIRequestContext,
  path: string,
  data: object,
): Promise<T> {
  const response = await request.post(`${API}${path}`, { data })
  expect(response.status(), `${path} → ${await response.text()}`).toBe(201)
  return (await response.json()) as T
}

interface Created {
  id: string
}

// Una formación y, si se piden, sus bloques con sus lecciones (por la API).
async function seed(
  request: APIRequestContext,
  name: string,
  blocks: { title: string; lessons?: string[] }[] = [],
): Promise<string> {
  const formation = await post<Created>(request, '/formations', {
    name,
    type: 'COURSE',
  })
  for (const block of blocks) {
    const created = await post<Created>(
      request,
      `/formations/${formation.id}/blocks`,
      { title: block.title },
    )
    for (const title of block.lessons ?? []) {
      await post(request, `/blocks/${created.id}/lessons`, { title })
    }
  }
  return formation.id
}

// Lectura de lo que se ve.
const blockTitles = (page: Page) =>
  page.getByRole('heading', { level: 3 }).allTextContents()
const block = (page: Page, title: string) =>
  page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { level: 3, name: title }) })
const lessonTitles = (page: Page, blockTitle: string) =>
  block(page, blockTitle)
    .getByRole('list', { name: `Lecciones de «${blockTitle}»` })
    .locator('p.font-medium')
    .allTextContents()
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })

async function addBlock(page: Page, title: string) {
  await button(page, 'Añadir bloque').click()
  await page.getByLabel('Título del bloque').fill(title)
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(
    page.getByRole('heading', { level: 3, name: title }),
  ).toBeVisible()
}

async function addLesson(
  page: Page,
  blockTitle: string,
  lesson: { title: string; description?: string },
) {
  await button(page, `Añadir lección a «${blockTitle}»`).click()
  await page.getByLabel('Título de la lección').fill(lesson.title)
  if (lesson.description) {
    await page.getByLabel(/^Descripción de la lección/).fill(lesson.description)
  }
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(
    block(page, blockTitle).getByText(lesson.title, { exact: true }),
  ).toBeVisible()
}

test.describe('Temario de una formación', () => {
  test('crear, reordenar, recargar y conservar el orden', async ({
    page,
    request,
  }) => {
    const name = unique('Temario e2e')
    const id = await seed(request, name)

    // Desde el listado, el nombre abre el detalle y su encabezado recibe el foco.
    await page.goto('/')
    await page
      .getByRole('listitem')
      .filter({ hasText: name })
      .getByRole('link', { name })
      .click()
    await expect(page).toHaveURL(new RegExp(`/formations/${id}$`))
    await expect(page.getByRole('heading', { level: 1, name })).toBeFocused()

    // Temario nuevo: estado vacío con «Añadir bloque».
    await expect(page.getByText(/todavía no tiene bloques/)).toBeVisible()
    await addBlock(page, 'Módulo 1')
    await expect(page.getByText(/todavía no tiene bloques/)).toHaveCount(0)
    await addBlock(page, 'Módulo 2')
    await addLesson(page, 'Módulo 1', {
      title: 'Lección A',
      description: 'Subtítulo 1\nSubtítulo 2',
    })
    await addLesson(page, 'Módulo 1', { title: 'Lección B' })
    await addLesson(page, 'Módulo 2', { title: 'Lección C' })
    expect(await blockTitles(page)).toEqual(['Módulo 1', 'Módulo 2'])
    expect(await lessonTitles(page, 'Módulo 1')).toEqual([
      'Lección A',
      'Lección B',
    ])

    // Reordenar con Subir y Bajar: un bloque y una lección.
    await button(page, 'Subir bloque «Módulo 2»').click()
    await expect.poll(() => blockTitles(page)).toEqual(['Módulo 2', 'Módulo 1'])
    await button(page, 'Bajar lección «Lección A»').click()
    await expect
      .poll(() => lessonTitles(page, 'Módulo 1'))
      .toEqual(['Lección B', 'Lección A'])

    // Recargar: el mismo orden, con la descripción y sus saltos de línea.
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(
      page.getByRole('heading', { level: 3, name: 'Módulo 1' }),
    ).toBeVisible()
    expect(await blockTitles(page)).toEqual(['Módulo 2', 'Módulo 1'])
    expect(await lessonTitles(page, 'Módulo 1')).toEqual([
      'Lección B',
      'Lección A',
    ])
    expect(await lessonTitles(page, 'Módulo 2')).toEqual(['Lección C'])
    await expect(block(page, 'Módulo 1').getByText(/Subtítulo 1/)).toHaveText(
      'Subtítulo 1\nSubtítulo 2',
    )
  })

  test('editar un bloque y una lección, y conservarlo al recargar', async ({
    page,
    request,
  }) => {
    const name = unique('Edición e2e')
    const id = await seed(request, name, [
      { title: 'Módulo 1', lessons: ['Lección A'] },
    ])
    await page.goto(`/formations/${id}`)

    await button(page, 'Editar bloque «Módulo 1»').click()
    await page.getByLabel('Título del bloque').fill('Módulo uno')
    await page.getByRole('button', { name: 'Guardar' }).click()
    await expect(
      page.getByRole('heading', { level: 3, name: 'Módulo uno' }),
    ).toBeVisible()

    await button(page, 'Editar lección «Lección A»').click()
    await page.getByLabel('Título de la lección').fill('Lección A bis')
    await page.getByLabel(/^Descripción de la lección/).fill('Una descripción')
    await page.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByText('Una descripción')).toBeVisible()

    await page.reload()
    await expect(
      page.getByRole('heading', { level: 3, name: 'Módulo uno' }),
    ).toBeVisible()
    expect(await lessonTitles(page, 'Módulo uno')).toEqual(['Lección A bis'])
    await expect(page.getByText('Una descripción')).toBeVisible()
  })

  test('un título vacío no se guarda y se indica qué campo falla', async ({
    page,
    request,
  }) => {
    const id = await seed(request, unique('Validación e2e'), [
      { title: 'Módulo 1' },
    ])
    await page.goto(`/formations/${id}`)

    await button(page, 'Añadir bloque').click()
    await page.getByLabel('Título del bloque').fill('   ')
    await page.getByRole('button', { name: 'Guardar' }).click()

    await expect(page.getByText('El título es obligatorio.')).toBeVisible()
    await expect(page.getByLabel('Título del bloque')).toBeFocused()
    expect(await blockTitles(page)).toEqual(['Módulo 1'])
    // Al cancelar, no se crea nada.
    await page.getByRole('button', { name: 'Cancelar' }).click()
    await page.reload()
    await expect(
      page.getByRole('heading', { level: 3, name: 'Módulo 1' }),
    ).toBeVisible()
    expect(await blockTitles(page)).toEqual(['Módulo 1'])
  })

  test('el estado vacío ofrece «Añadir bloque» una sola vez', async ({
    page,
    request,
  }) => {
    const id = await seed(request, unique('Vacío e2e'))
    await page.goto(`/formations/${id}`)

    await expect(page.getByText(/todavía no tiene bloques/)).toBeVisible()
    await expect(button(page, 'Añadir bloque')).toHaveCount(1)
    // Sin lecciones, el avance es «Sin temario» (HU-03), una sola vez.
    await expect(page.getByText('Sin temario')).toHaveCount(1)
  })

  test.describe('formación inexistente', () => {
    for (const id of [
      '00000000-0000-4000-8000-000000000000',
      'no-es-un-uuid',
    ]) {
      test(`«no encontrada» con vuelta al listado (${id})`, async ({
        page,
      }) => {
        await page.goto(`/formations/${id}`)

        await expect(
          page.getByRole('heading', {
            level: 1,
            name: 'Formación no encontrada',
          }),
        ).toBeVisible()
        await expect(button(page, 'Añadir bloque')).toHaveCount(0)
        await page.getByRole('link', { name: 'Ir a Mis formaciones' }).click()
        await expect(page).toHaveURL(/\/$/)
      })
    }
  })

  test('eliminar una lección: cancelar no cambia nada y confirmar elimina solo esa', async ({
    page,
    request,
  }) => {
    const id = await seed(request, unique('Eliminar lección e2e'), [
      { title: 'Módulo 1', lessons: ['L1', 'L2', 'L3'] },
      { title: 'Módulo 2', lessons: ['L4'] },
    ])
    await page.goto(`/formations/${id}`)
    await expect(
      page.getByRole('heading', { level: 3, name: 'Módulo 1' }),
    ).toBeVisible()

    await button(page, 'Eliminar lección «L2»').click()
    await expect(page.getByRole('group')).toContainText(
      'Se eliminará la lección «L2»',
    )
    await page.getByRole('button', { name: 'Cancelar' }).click()
    expect(await lessonTitles(page, 'Módulo 1')).toEqual(['L1', 'L2', 'L3'])

    await button(page, 'Eliminar lección «L2»').click()
    await page.getByRole('button', { name: 'Confirmar eliminación' }).click()
    await expect
      .poll(() => lessonTitles(page, 'Módulo 1'))
      .toEqual(['L1', 'L3'])

    await page.reload()
    await expect(
      page.getByRole('heading', { level: 3, name: 'Módulo 1' }),
    ).toBeVisible()
    expect(await lessonTitles(page, 'Módulo 1')).toEqual(['L1', 'L3'])
    expect(await lessonTitles(page, 'Módulo 2')).toEqual(['L4'])
  })

  test('eliminar un bloque: cancelar no cambia nada y confirmar elimina el bloque con sus lecciones', async ({
    page,
    request,
  }) => {
    const id = await seed(request, unique('Eliminar bloque e2e'), [
      { title: 'Módulo 1', lessons: ['L1', 'L2'] },
      { title: 'Módulo 2', lessons: ['L3'] },
    ])
    await page.goto(`/formations/${id}`)
    await expect(
      page.getByRole('heading', { level: 3, name: 'Módulo 1' }),
    ).toBeVisible()

    await button(page, 'Eliminar bloque «Módulo 1»').click()
    await expect(page.getByRole('group')).toContainText('todas sus lecciones')
    await page.getByRole('button', { name: 'Cancelar' }).click()
    expect(await blockTitles(page)).toEqual(['Módulo 1', 'Módulo 2'])

    await button(page, 'Eliminar bloque «Módulo 1»').click()
    await page.getByRole('button', { name: 'Confirmar eliminación' }).click()
    await expect.poll(() => blockTitles(page)).toEqual(['Módulo 2'])
    await expect(page.getByText('L1', { exact: true })).toHaveCount(0)

    await page.reload()
    await expect(
      page.getByRole('heading', { level: 3, name: 'Módulo 2' }),
    ).toBeVisible()
    expect(await blockTitles(page)).toEqual(['Módulo 2'])
    expect(await lessonTitles(page, 'Módulo 2')).toEqual(['L3'])

    // El último bloque vuelve a mostrar el estado vacío.
    await button(page, 'Eliminar bloque «Módulo 2»').click()
    await page.getByRole('button', { name: 'Confirmar eliminación' }).click()
    await expect(page.getByText(/todavía no tiene bloques/)).toBeVisible()
    await expect(button(page, 'Añadir bloque')).toHaveCount(1)
  })

  test('el listado muestra el avance de cada tarjeta y el nombre abre el detalle', async ({
    page,
    request,
  }) => {
    // Con lecciones, la tarjeta muestra un porcentaje; sin ellas, «Sin temario».
    const withSyllabus = unique('Con bloques e2e')
    const without = unique('Sin bloques e2e')
    const id = await seed(request, withSyllabus, [
      { title: 'Módulo 1', lessons: ['L1'] },
    ])
    await seed(request, without)

    await page.goto('/')
    const card = (name: string) =>
      page.getByRole('listitem').filter({ hasText: name })
    await expect(card(withSyllabus)).toBeVisible()
    await expect(card(withSyllabus)).toContainText('0 %')
    await expect(card(withSyllabus)).toContainText(
      'Próxima lección: L1 · Módulo 1',
    )
    await expect(card(withSyllabus).getByText('Sin temario')).toHaveCount(0)
    await expect(card(without)).toBeVisible()
    await expect(card(without).getByText('Sin temario')).toBeVisible()

    await page.getByRole('link', { name: withSyllabus }).click()
    await expect(page).toHaveURL(new RegExp(`/formations/${id}$`))
    await expect(
      page.getByRole('heading', { level: 3, name: 'Módulo 1' }),
    ).toBeVisible()
  })

  test('se puede añadir un bloque solo con el teclado', async ({
    page,
    request,
  }) => {
    const id = await seed(request, unique('Teclado e2e'))
    await page.goto(`/formations/${id}`)

    await button(page, 'Añadir bloque').focus()
    await page.keyboard.press('Enter')
    await expect(page.getByLabel('Título del bloque')).toBeFocused()
    await page.keyboard.type('Módulo con teclado')
    await page.keyboard.press('Enter')

    await expect(
      page.getByRole('heading', { level: 3, name: 'Módulo con teclado' }),
    ).toBeVisible()
    await expect(button(page, 'Añadir bloque')).toBeFocused()
  })
})
