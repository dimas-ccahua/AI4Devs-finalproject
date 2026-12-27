import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test'

// Sugerencias de proyectos (HU-04) de punta a punta: navegador real, backend de
// pruebas (3002, con su adaptador real de Ollama) y un Ollama FALSO (11436). No
// hay ningún modelo real. El backend admite una sola generación a la vez y es
// global, así que este archivo corre en serie. Cada prueba crea su formación,
// con un nombre único: el Ollama falso asocia su comportamiento a ese nombre.
test.describe.configure({ mode: 'serial' })

const API = 'http://localhost:3002'
const OLLAMA = 'http://127.0.0.1:11436'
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

// Una formación con «Módulo 1» (A, B, C) y las lecciones indicadas completadas.
async function seed(
  request: APIRequestContext,
  options: { done?: string[]; description?: string } = {},
): Promise<Seeded> {
  const name = unique('Práctica')
  const formation = await post<{ id: string }>(request, '/formations', {
    name,
    type: 'COURSE',
  })
  const block = await post<{ id: string }>(
    request,
    `/formations/${formation.id}/blocks`,
    { title: 'Módulo 1' },
  )
  for (const title of ['Lección A', 'Lección B', 'Lección C']) {
    const lesson = await post<{ id: string }>(
      request,
      `/blocks/${block.id}/lessons`,
      title === 'Lección A' && options.description
        ? { title, description: options.description }
        : { title },
    )
    if (options.done?.includes(title)) {
      const response = await request.put(
        `${API}/lessons/${lesson.id}/completion`,
        { data: { completed: true } },
      )
      expect(response.status()).toBe(200)
    }
  }
  return { id: formation.id, name }
}

const scenario = (
  request: APIRequestContext,
  name: string,
  mode: string,
  ms?: number,
) => request.post(`${OLLAMA}/__scenario`, { data: { name, mode, ms } })

const received = async (request: APIRequestContext, name: string) =>
  (await (
    await request.get(`${OLLAMA}/__calls?name=${encodeURIComponent(name)}`)
  ).json()) as { count: number; last: { user: string } | null }

const section = (page: Page) =>
  page.getByRole('region', { name: 'Sugerencias de proyectos' })
const toggle = (page: Page, title: string) =>
  page.getByRole('button', { name: `Completada: ${title}`, exact: true })

// Cuenta las peticiones de generación que salen del navegador.
function countGenerations(page: Page) {
  let count = 0
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/suggestions')) {
      count++
    }
  })
  return () => count
}

test('pedir sugerencias: ideas con sus lecciones, el aviso y el límite configurado', async ({
  page,
  request,
}) => {
  const { id, name } = await seed(request, { done: ['Lección A', 'Lección C'] })
  await page.goto(`/formations/${id}`)

  // Antes de pedir: solo la acción y el límite, ninguna idea.
  const ask = section(page).getByRole('button', { name: 'Pedir sugerencias' })
  await expect(ask).toBeVisible()
  await expect(
    section(page).getByText(
      /^Límite: \d+ peticiones de generación por hora\.$/,
    ),
  ).toBeVisible()
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveCount(0)
  expect((await received(request, name)).count).toBe(0)

  await ask.click()
  await expect(
    section(page).getByRole('heading', { name: `Calculadora de ${name}` }),
  ).toBeVisible()
  await expect(
    section(page).getByRole('heading', { name: `Conversor de ${name}` }),
  ).toBeVisible()
  await expect(
    section(page).getByText('Una herramienta que suma y resta.'),
  ).toBeVisible()
  // Las lecciones que respaldan, con el título de su bloque: solo las
  // completadas, que son las que recibió el Ollama falso.
  await expect(
    section(page)
      .getByText(/Lección A ·/)
      .first(),
  ).toBeVisible()
  await expect(section(page).getByText(/Lección C ·/)).toBeVisible()
  await expect(section(page).getByText(/Lección B/)).toHaveCount(0)
  await expect(section(page)).toContainText('no demuestra dominio')
  await expect(section(page)).not.toContainText(/restan|quedan/i)

  // Lo que recibió la IA: solo lo acordado.
  const { last } = await received(request, name)
  expect(last!.user).toContain('[L1] Bloque: Módulo 1 | Lección: Lección A')
  expect(last!.user).toContain('[L2] Bloque: Módulo 1 | Lección: Lección C')
  expect(last!.user).not.toContain('Lección B')
  expect(last!.user).not.toContain(id)
})

test('Intro y Espacio piden las ideas, una sola petición cada vez', async ({
  page,
  request,
}) => {
  const { id, name } = await seed(request, { done: ['Lección A'] })
  const generations = countGenerations(page)
  await page.goto(`/formations/${id}`)

  await section(page).getByRole('button', { name: 'Pedir sugerencias' }).focus()
  await page.keyboard.press('Enter')
  await expect(
    section(page).getByRole('heading', { name: `Calculadora de ${name}` }),
  ).toBeVisible()
  expect(generations()).toBe(1)

  const again = section(page).getByRole('button', { name: 'Pedir otras ideas' })
  await again.focus()
  await page.keyboard.press('Space')
  await expect.poll(generations).toBe(2)
  await expect(again).toBeVisible()
  await expect.poll(async () => (await received(request, name)).count).toBe(2)
})

test('mientras se genera: estado de carga, acción aria-disabled y una sola petición', async ({
  page,
  request,
}) => {
  const { id, name } = await seed(request, { done: ['Lección A'] })
  await scenario(request, name, 'slow', 1500)
  const generations = countGenerations(page)
  await page.goto(`/formations/${id}`)

  const ask = section(page).getByRole('button', { name: 'Pedir sugerencias' })
  await ask.click()
  await expect(section(page).getByRole('status')).toContainText(
    'Generando ideas',
  )
  await expect(ask).toHaveAttribute('aria-disabled', 'true')
  // Playwright trata `aria-disabled` como deshabilitado y esperaría a que
  // terminara la carga: se fuerza el clic para activar la acción mientras genera.
  await ask.click({ force: true })
  await ask.click({ force: true })
  await page.keyboard.press('Enter')

  await expect(
    section(page).getByRole('heading', { name: `Calculadora de ${name}` }),
  ).toBeVisible()
  expect(generations()).toBe(1)
  expect((await received(request, name)).count).toBe(1)
})

test('un error del proveedor: mensaje con reintento, sin ideas y sin reintento automático', async ({
  page,
  request,
}) => {
  const { id, name } = await seed(request, { done: ['Lección A'] })
  await scenario(request, name, 'error')
  const generations = countGenerations(page)
  await page.goto(`/formations/${id}`)

  await section(page).getByRole('button', { name: 'Pedir sugerencias' }).click()
  await expect(section(page).getByRole('alert')).toContainText(
    'No se pudieron generar las ideas',
  )
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveCount(0)
  // Nada vuelve a enviarse solo.
  await page.waitForTimeout(1500)
  expect(generations()).toBe(1)
  expect((await received(request, name)).count).toBe(1)

  // El temario y el avance no cambian.
  await expect(toggle(page, 'Lección A')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('region', { name: 'Avance' })).toContainText(
    '33 %',
  )

  // Reintento manual: una sola petición nueva.
  await scenario(request, name, 'ok')
  await section(page)
    .getByRole('button', { name: 'Volver a intentarlo' })
    .click()
  await expect(
    section(page).getByRole('heading', { name: `Calculadora de ${name}` }),
  ).toBeVisible()
  expect(generations()).toBe(2)
})

test('una respuesta inválida de la IA se descarta entera: error y ninguna idea', async ({
  page,
  request,
}) => {
  const { id, name } = await seed(request, { done: ['Lección A'] })
  await scenario(request, name, 'invalid')
  await page.goto(`/formations/${id}`)

  await section(page).getByRole('button', { name: 'Pedir sugerencias' }).click()
  await expect(section(page).getByRole('alert')).toContainText(
    'No se pudieron generar las ideas',
  )
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveCount(0)
  await expect(section(page)).not.toContainText('Resultado esperado')
})

test('sin lecciones completadas se explica qué falta y no se envía nada', async ({
  page,
  request,
}) => {
  const { id, name } = await seed(request)
  const generations = countGenerations(page)
  await page.goto(`/formations/${id}`)

  await expect(section(page)).toContainText(
    'marca al menos una lección como completada',
  )
  await expect(section(page).getByRole('button')).toHaveCount(0)
  expect(generations()).toBe(0)
  expect((await received(request, name)).count).toBe(0)

  // Al marcar una lección aparece la acción.
  await toggle(page, 'Lección A').click()
  await expect(
    section(page).getByRole('button', { name: 'Pedir sugerencias' }),
  ).toBeVisible()
})

test('sin Ollama o sin el modelo: las sugerencias no están disponibles y el resto sigue funcionando', async ({
  page,
  request,
}) => {
  const { id, name } = await seed(request, { done: ['Lección A'] })
  await scenario(request, name, 'missing')
  await page.goto(`/formations/${id}`)

  await section(page).getByRole('button', { name: 'Pedir sugerencias' }).click()
  const alert = section(page).getByRole('alert')
  await expect(alert).toContainText('no están disponibles')
  await expect(alert.locator('code').first()).toHaveText('make ai-setup')
  await expect(alert).toContainText('make start')
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveCount(0)

  // HU-03 sigue funcionando.
  await toggle(page, 'Lección B').click()
  await expect(toggle(page, 'Lección B')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.reload()
  await expect(toggle(page, 'Lección B')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('el contenido por encima del tope se explica, sin llamar a la IA ni recortar', async ({
  page,
  request,
}) => {
  const { id, name } = await seed(request, {
    done: ['Lección A'],
    description: 'palabra '.repeat(1700),
  })
  await page.goto(`/formations/${id}`)

  await section(page).getByRole('button', { name: 'Pedir sugerencias' }).click()
  await expect(section(page).getByRole('alert')).toContainText(
    'demasiado contenido',
  )
  await expect(section(page).getByRole('alert')).toContainText(
    'no se recorta nada',
  )
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveCount(0)
  expect((await received(request, name)).count).toBe(0)
})

test('al alcanzar el límite se indica cuánto falta con retryAfterSeconds', async ({
  page,
  request,
}) => {
  // El límite real (10 por hora) lo prueba Jest; aquí se comprueba solo cómo lo
  // muestra el navegador, con la respuesta 429 simulada.
  const { id, name } = await seed(request, { done: ['Lección A'] })
  await page.route('**/formations/*/suggestions', (route) =>
    route.fulfill({
      status: 429,
      contentType: 'application/json',
      headers: { 'Retry-After': '750' },
      body: JSON.stringify({
        statusCode: 429,
        error: 'Too Many Requests',
        message: 'Generation request limit reached',
        retryAfterSeconds: 750,
      }),
    }),
  )
  await page.goto(`/formations/${id}`)

  await section(page).getByRole('button', { name: 'Pedir sugerencias' }).click()
  const alert = section(page).getByRole('alert')
  await expect(alert).toContainText('límite de peticiones de generación')
  await expect(alert).toContainText('volver a intentarlo en 12 min 30 s')
  await expect(section(page)).not.toContainText(/restan|quedan/i)
  // El límite configurado sigue junto al botón; no hay contador.
  await expect(section(page).getByText(/^Límite: /)).toBeVisible()
  expect((await received(request, name)).count).toBe(0)
})

test('marcar una lección retira las ideas; recargar también', async ({
  page,
  request,
}) => {
  const { id, name } = await seed(request, { done: ['Lección A'] })
  await page.goto(`/formations/${id}`)

  const idea = section(page).getByRole('heading', {
    name: `Calculadora de ${name}`,
  })
  await section(page).getByRole('button', { name: 'Pedir sugerencias' }).click()
  await expect(idea).toBeVisible()

  await toggle(page, 'Lección B').click()
  await expect(toggle(page, 'Lección B')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(idea).toHaveCount(0)
  await expect(
    section(page).getByRole('button', { name: 'Pedir sugerencias' }),
  ).toBeVisible()

  // Volver a pedir y recargar: las ideas no se guardan.
  await section(page).getByRole('button', { name: 'Pedir sugerencias' }).click()
  await expect(idea).toBeVisible()
  await page.reload()
  await expect(
    section(page).getByRole('button', { name: 'Pedir sugerencias' }),
  ).toBeVisible()
  await expect(idea).toHaveCount(0)
})

test('si una lección citada cambia durante la generación, el backend descarta la respuesta y se pide de nuevo', async ({
  page,
  request,
}) => {
  const { id, name } = await seed(request, { done: ['Lección A'] })
  await scenario(request, name, 'slow', 2500)
  await page.goto(`/formations/${id}`)

  await section(page).getByRole('button', { name: 'Pedir sugerencias' }).click()
  await expect(section(page).getByRole('status')).toContainText(
    'Generando ideas',
  )

  // Mientras el Ollama falso «genera», otro cliente edita el título de la
  // lección citada directamente por la API: el navegador no se entera.
  const detail = await (await request.get(`${API}/formations/${id}`)).json()
  const lessonId = detail.blocks[0].lessons[0].id as string
  const edited = await request.patch(`${API}/lessons/${lessonId}`, {
    data: { title: 'Lección A editada' },
  })
  expect(edited.status()).toBe(200)

  await expect(section(page)).toContainText('se descartaron', {
    timeout: 10_000,
  })
  await expect(section(page).getByRole('heading', { level: 3 })).toHaveCount(0)
  expect((await received(request, name)).count).toBe(1)

  // Pedirla de nuevo funciona con el contenido actual.
  await scenario(request, name, 'ok')
  await section(page).getByRole('button', { name: 'Pedir sugerencias' }).click()
  await expect(
    section(page).getByRole('heading', { name: `Calculadora de ${name}` }),
  ).toBeVisible()
  expect((await received(request, name)).last!.user).toContain(
    'Lección A editada',
  )
})

test('las sugerencias solo están en el detalle: las tarjetas de «Mis formaciones» no las ofrecen', async ({
  page,
  request,
}) => {
  const { name } = await seed(request, { done: ['Lección A'] })
  await page.goto('/')
  const card = page.getByRole('listitem').filter({ hasText: name })
  await expect(card).toBeVisible()
  await expect(card).not.toContainText(/sugerenc/i)
  await expect(page.getByRole('button', { name: /sugerencias/i })).toHaveCount(
    0,
  )
})
