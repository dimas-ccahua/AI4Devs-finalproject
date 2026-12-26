import { expect, test, type Page } from '@playwright/test'

// Los servidores los arranca `playwright.config.ts`: backend de pruebas en 3002
// (base `DATABASE_URL_TEST`) y Vite en 5174. Cada prueba usa nombres únicos y no
// borra datos.
const API = 'http://localhost:3002/formations'
const unique = (prefix: string) =>
  `${prefix} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const item = (page: Page, name: string) =>
  page.getByRole('listitem').filter({ hasText: name })

async function createWithForm(
  page: Page,
  fields: { name: string; url?: string },
) {
  await page.goto('/formations/new')
  await page.getByLabel(/^Nombre/).fill(fields.name)
  await page.getByLabel(/^Tipo de formación/).selectOption('COURSE')
  if (fields.url) {
    await page.getByLabel(/^URL/).fill(fields.url)
  }
  await page.getByRole('button', { name: 'Guardar' }).click()
}

test.describe('Alta y listado de formaciones', () => {
  test('crear con teclado, ver el listado, «atrás», recargar y abrir el enlace', async ({
    page,
    context,
  }) => {
    test.setTimeout(90_000)
    const name = unique('Curso e2e teclado')
    const url = `https://example.com/${name.replace(/\s+/g, '-')}`

    // Navegación sin ratón: del listado a «Añadir formación» con Intro.
    await page.goto('/')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Mis formaciones' }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Añadir formación' }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/formations\/new$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Añadir formación' }),
    ).toBeFocused()

    await page.getByLabel(/^Nombre/).focus()
    await page.keyboard.type(name)
    await page.keyboard.press('Tab')
    await expect(page.getByLabel(/^Tipo de formación/)).toBeFocused()
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown')
    await expect(page.getByLabel(/^Tipo de formación/)).toHaveValue('DIPLOMA')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Pruebas')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Nivelia')
    await page.keyboard.press('Tab')
    await page.keyboard.type(url)
    await page.keyboard.press('Enter')

    // Vuelve al listado con la formación y el foco en el encabezado.
    const heading = page.getByRole('heading', {
      level: 1,
      name: 'Mis formaciones',
    })
    await expect(heading).toBeFocused()
    await expect(page).toHaveURL(/\/$/)
    const created = item(page, name)
    await expect(created).toBeVisible()
    await expect(created.getByText('Diplomado')).toBeVisible()
    await expect(created.getByText('Pruebas')).toBeVisible()
    await expect(created.getByText('Nivelia')).toBeVisible()
    // Una formación nueva no tiene lecciones: su avance es «Sin temario».
    await expect(created.getByText('Sin temario')).toBeVisible()

    // «Atrás» no vuelve al formulario enviado.
    await page.goBack()
    await expect(page).not.toHaveURL(/formations\/new/)

    // Recargar: sigue en el listado, obtenido de la API.
    await page.reload()
    await expect(item(page, name)).toBeVisible()

    // El enlace se abre en una pestaña nueva, sin `opener` y sin salir a la red.
    await context.route('https://example.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<p>interceptada</p>' }),
    )
    const link = item(page, name).getByRole('link', {
      name: 'Ver formación original',
    })
    await expect(link).toHaveAttribute('href', url)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      link.click(),
    ])
    await popup.waitForLoadState()
    expect(popup.url()).toBe(url)
    expect(
      await popup.evaluate(
        () => (globalThis as { opener?: unknown }).opener ?? null,
      ),
    ).toBeNull()
    await expect(page).toHaveURL(/\/$/)
  })

  test('sin URL no hay enlace', async ({ page }) => {
    const name = unique('Curso e2e sin URL')
    await createWithForm(page, { name })
    await expect(item(page, name)).toBeVisible()
    // Solo el nombre enlaza (al detalle): no hay enlace a la formación original.
    await expect(item(page, name).getByRole('link')).toHaveCount(1)
    await expect(
      item(page, name).getByRole('link', { name: 'Ver formación original' }),
    ).toHaveCount(0)
  })

  test('una URL que el navegador acepta y la API rechaza muestra el error junto al campo', async ({
    page,
  }) => {
    const name = unique('Curso e2e URL rechazada')
    await page.goto('/formations/new')
    await page.getByLabel(/^Nombre/).fill(name)
    await page.getByLabel(/^Tipo de formación/).selectOption('COURSE')
    await page.getByLabel(/^URL/).fill('https://exa%20mple.com')

    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.url() === API && r.request().method() === 'POST',
      ),
      page.getByRole('button', { name: 'Guardar' }).click(),
    ])
    expect(response.status()).toBe(400)

    const url = page.getByLabel(/^URL/)
    await expect(url).toHaveAttribute('aria-invalid', 'true')
    await expect(url).toHaveAccessibleDescription(/^La URL no es válida/)
    await expect(url).toBeFocused()
    await expect(page).toHaveURL(/formations\/new$/)
    await expect(page.getByLabel(/^Nombre/)).toHaveValue(name)
    await expect(page.getByRole('button', { name: 'Guardar' })).toBeEnabled()
  })

  test('una URL que Chromium no analiza y la API admite se envía y se guarda', async ({
    page,
  }) => {
    const name = unique('Curso e2e URL Unicode')
    const url = `https://a${String.fromCharCode(0x0870)}b.com/${Date.now()}`
    await createWithForm(page, { name, url })

    const created = item(page, name)
    await expect(created).toBeVisible()
    await expect(
      created.getByRole('link', { name: 'Ver formación original' }),
    ).toHaveAttribute('href', url)
  })

  test('errores en el cliente: sin petición y con el foco en el primer campo', async ({
    page,
  }) => {
    const requests: string[] = []
    page.on('request', (r) => {
      if (r.method() === 'POST') requests.push(r.url())
    })
    await page.goto('/formations/new')
    await page.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByText('El nombre es obligatorio.')).toBeVisible()
    await expect(page.getByLabel(/^Nombre/)).toBeFocused()
    expect(requests).toEqual([])
  })

  test('en pantalla pequeña se vuelve a «Mis formaciones» desde el encabezado', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await page.goto('/formations/new')
    await expect(page.getByTestId('sidebar')).toBeHidden()
    await page.getByRole('link', { name: 'Nivelia' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Mis formaciones' }),
    ).toBeVisible()
    await expect(page).toHaveURL(/\/$/)
  })

  test('una ruta desconocida muestra el mensaje y permite volver', async ({
    page,
  }) => {
    await page.goto('/no/existe')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Página no encontrada' }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Ir a Mis formaciones' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Mis formaciones' }),
    ).toBeVisible()
  })
})

// El listado vacío y los errores dependen de datos controlados: se interceptan
// las respuestas de `GET /formations`. Las cabeceras CORS son necesarias porque
// el frontend (5174) y la API (3002) son orígenes distintos.
const CORS = { 'access-control-allow-origin': 'http://localhost:5174' }

test.describe('Estados del listado', () => {
  test('sin formaciones: estado vacío con la acción de añadir', async ({
    page,
  }) => {
    await page.route(API, (route) =>
      route.fulfill({ status: 200, headers: CORS, json: [] }),
    )
    await page.goto('/')
    await expect(
      page.getByText('Aún no has añadido ninguna formación.'),
    ).toBeVisible()
    const add = page.getByRole('link', { name: 'Añadir formación' })
    await expect(add).toHaveCount(1)
    await add.click()
    await expect(page).toHaveURL(/formations\/new$/)
  })

  test('error de la API: mensaje con reintento y, al reintentar, el listado', async ({
    page,
  }) => {
    // `StrictMode` repite la petición inicial en desarrollo: el fallo se
    // controla con un indicador, no contando llamadas.
    let failing = true
    await page.route(API, (route) =>
      failing
        ? route.fulfill({
            status: 500,
            headers: CORS,
            json: { message: 'secreto' },
          })
        : route.fulfill({ status: 200, headers: CORS, json: [] }),
    )
    await page.goto('/')
    const alert = page.getByRole('alert')
    await expect(alert).toContainText('No se pudieron cargar las formaciones')
    await expect(alert).not.toContainText('secreto')

    failing = false
    await page.getByRole('button', { name: 'Reintentar' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Mis formaciones' }),
    ).toBeFocused()
    await expect(
      page.getByText('Aún no has añadido ninguna formación.'),
    ).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('sin conexión con la API: mensaje con reintento', async ({ page }) => {
    await page.route(API, (route) => route.abort('connectionrefused'))
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText('No se pudieron cargar')
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible()
  })

  test('una respuesta con estructura incompatible es un error, no un listado vacío', async ({
    page,
  }) => {
    await page.route(API, (route) =>
      route.fulfill({ status: 200, headers: CORS, json: [{ id: 1 }] }),
    )
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText('No se pudieron cargar')
    await expect(page.getByText('Aún no has añadido')).toHaveCount(0)
  })
})
