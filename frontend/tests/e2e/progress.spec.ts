import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test'

// Avance y marcado de lecciones (HU-03) contra el backend de pruebas (3002) y
// Vite (5174): marcar, recargar, desmarcar, 0 de N, 100 %, «Sin temario», la
// próxima lección y el mismo avance en el listado y en el detalle, y el teclado
// real. Cada prueba crea su propia formación, por la API, con un nombre único.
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

interface Seeded {
  id: string
  name: string
}

// Una formación y sus bloques con sus lecciones, por la API.
async function seedBlocks(
  request: APIRequestContext,
  blocks: { title: string; lessons: string[] }[],
): Promise<Seeded> {
  const name = unique('Avance')
  const formation = await post<{ id: string }>(request, '/formations', {
    name,
    type: 'COURSE',
  })
  for (const block of blocks) {
    const created = await post<{ id: string }>(
      request,
      `/formations/${formation.id}/blocks`,
      { title: block.title },
    )
    for (const title of block.lessons) {
      await post(request, `/blocks/${created.id}/lessons`, { title })
    }
  }
  return { id: formation.id, name }
}

// Una formación con un bloque y las lecciones indicadas.
async function seed(request: APIRequestContext, lessons: string[]) {
  return (await seedBlocks(request, [{ title: 'Módulo 1', lessons }])).id
}

const section = (page: Page) => page.getByRole('region', { name: 'Avance' })
const card = (page: Page, name: string) =>
  page.getByRole('listitem').filter({ hasText: name })

const toggle = (page: Page, title: string) =>
  page.getByRole('button', { name: `Completada: ${title}`, exact: true })

test('Intro marca y Espacio desmarca una lección, una sola vez cada uno y con el foco en el control', async ({
  page,
  request,
}) => {
  const id = await seed(request, ['Lección A', 'Lección B'])
  await page.goto(`/formations/${id}`)
  const control = toggle(page, 'Lección A')
  await expect(control).toHaveAttribute('aria-pressed', 'false')

  // Intro marca.
  await control.focus()
  await page.keyboard.press('Enter')
  await expect(control).toHaveAttribute('aria-pressed', 'true')
  await expect(control).toBeFocused()
  await expect(page.getByRole('region', { name: 'Avance' })).toContainText(
    '50 %',
  )

  // El cambio se conserva al recargar.
  await page.reload()
  await expect(toggle(page, 'Lección A')).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  // Espacio desmarca.
  await toggle(page, 'Lección A').focus()
  await page.keyboard.press('Space')
  await expect(toggle(page, 'Lección A')).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await expect(toggle(page, 'Lección A')).toBeFocused()
  await expect(page.getByRole('region', { name: 'Avance' })).toContainText(
    '0 %',
  )

  // Espacio marca y la otra lección no cambia.
  await page.keyboard.press('Space')
  await expect(toggle(page, 'Lección A')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(toggle(page, 'Lección B')).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})

test('se llega al control con el tabulador', async ({ page, request }) => {
  const id = await seed(request, ['Lección A'])
  await page.goto(`/formations/${id}`)
  const control = toggle(page, 'Lección A')

  for (
    let i = 0;
    i < 30 && !(await control.evaluate((el) => el.matches(':focus')));
    i++
  ) {
    await page.keyboard.press('Tab')
  }

  await expect(control).toBeFocused()
})

// Dos bloques y cinco lecciones: A, B, C | D, E.
const TWO_BLOCKS = [
  { title: 'Fundamentos', lessons: ['Lección A', 'Lección B', 'Lección C'] },
  { title: 'Práctica', lessons: ['Lección D', 'Lección E'] },
]

test('marcar, recargar y desmarcar: el avance y la próxima lección siguen a cada cambio', async ({
  page,
  request,
}) => {
  const { id } = await seedBlocks(request, TWO_BLOCKS)
  await page.goto(`/formations/${id}`)
  await expect(section(page)).toContainText('0 %')

  await toggle(page, 'Lección A').click()
  await expect(toggle(page, 'Lección A')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(section(page)).toContainText('20 %')
  await expect(section(page)).toContainText(
    'Próxima lección: Lección B · Fundamentos',
  )

  // Recargar conserva el estado, el avance y la próxima lección.
  await page.reload()
  await expect(toggle(page, 'Lección A')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(section(page)).toContainText('20 %')
  await expect(section(page)).toContainText('Próxima lección: Lección B')

  // Desmarcar no pide confirmación y la lección vuelve a ser la próxima.
  await toggle(page, 'Lección A').click()
  await expect(toggle(page, 'Lección A')).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await expect(page.getByRole('group')).toHaveCount(0)
  await expect(section(page)).toContainText('0 %')
  await expect(section(page)).toContainText('Próxima lección: Lección A')
  await page.reload()
  await expect(toggle(page, 'Lección A')).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})

test('la próxima lección es la primera pendiente aunque haya completadas después', async ({
  page,
  request,
}) => {
  const { id } = await seedBlocks(request, TWO_BLOCKS)
  await page.goto(`/formations/${id}`)

  await toggle(page, 'Lección C').click()
  await toggle(page, 'Lección E').click()

  await expect(section(page)).toContainText('40 %')
  await expect(section(page)).toContainText(
    'Próxima lección: Lección A · Fundamentos',
  )
  await expect(section(page)).not.toContainText('Lección C')
})

test('completar todas las lecciones: 100 % y ninguna próxima lección, también tras recargar', async ({
  page,
  request,
}) => {
  const { id, name } = await seedBlocks(request, [
    { title: 'Módulo 1', lessons: ['Lección A', 'Lección B'] },
  ])
  await page.goto(`/formations/${id}`)

  await toggle(page, 'Lección A').click()
  await expect(section(page)).toContainText('50 %')
  await toggle(page, 'Lección B').click()

  await expect(section(page)).toContainText('100 %')
  await expect(section(page)).not.toContainText('Próxima lección')
  await page.reload()
  await expect(section(page)).toContainText('100 %')
  await expect(section(page)).not.toContainText('Próxima lección')

  await page.goto('/')
  await expect(card(page, name)).toContainText('100 %')
  await expect(card(page, name)).not.toContainText('Próxima lección')
})

test.describe('«Sin temario»', () => {
  test('una formación sin bloques', async ({ page, request }) => {
    const { id, name } = await seedBlocks(request, [])

    await page.goto(`/formations/${id}`)
    await expect(section(page)).toContainText('Sin temario')
    await expect(section(page)).not.toContainText('%')
    await expect(page.getByRole('progressbar')).toHaveCount(0)

    await page.goto('/')
    await expect(card(page, name)).toContainText('Sin temario')
    await expect(card(page, name)).not.toContainText('Próxima lección')
  })

  test('una formación con solo bloques vacíos', async ({ page, request }) => {
    const { id, name } = await seedBlocks(request, [
      { title: 'Vacío 1', lessons: [] },
      { title: 'Vacío 2', lessons: [] },
    ])

    await page.goto(`/formations/${id}`)
    await expect(section(page)).toContainText('Sin temario')
    await expect(page.getByRole('progressbar')).toHaveCount(0)
    await expect(section(page)).not.toContainText('Próxima lección')

    await page.goto('/')
    await expect(card(page, name)).toContainText('Sin temario')
  })
})

test('«Mis formaciones» y el detalle muestran el mismo avance y la misma próxima lección', async ({
  page,
  request,
}) => {
  const { id, name } = await seedBlocks(request, TWO_BLOCKS)
  await page.goto(`/formations/${id}`)
  await toggle(page, 'Lección A').click()
  await toggle(page, 'Lección B').click()
  await expect(section(page)).toContainText('40 %')

  await page.goto('/')

  const item = card(page, name)
  await expect(item).toContainText('40 %')
  await expect(item).toContainText('Próxima lección: Lección C · Fundamentos')
  // La próxima lección es texto, sin enlace propio: el único enlace al detalle
  // es el nombre.
  await expect(item.getByRole('link')).toHaveCount(1)
  await expect(item.getByRole('link', { name })).toHaveAttribute(
    'href',
    `/formations/${id}`,
  )
  await item.getByRole('link', { name }).click()
  await expect(section(page)).toContainText('40 %')
  await expect(section(page)).toContainText(
    'Próxima lección: Lección C · Fundamentos',
  )
})

test('el avance sigue al temario: borrar una lección completada recalcula el porcentaje', async ({
  page,
  request,
}) => {
  const { id } = await seedBlocks(request, [
    { title: 'Módulo 1', lessons: ['Lección A', 'Lección B', 'Lección C'] },
  ])
  await page.goto(`/formations/${id}`)
  await toggle(page, 'Lección A').click()
  await expect(section(page)).toContainText('33 %')

  await page
    .getByRole('button', { name: 'Eliminar lección «Lección A»', exact: true })
    .click()
  await page.getByRole('button', { name: 'Confirmar eliminación' }).click()

  await expect(toggle(page, 'Lección A')).toHaveCount(0)
  await expect(section(page)).toContainText('0 %')
  await expect(section(page)).toContainText('Próxima lección: Lección B')
})
