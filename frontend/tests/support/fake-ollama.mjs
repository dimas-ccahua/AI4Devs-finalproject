// Ollama FALSO para las pruebas de Playwright (HU-04). Nunca habla con un
// Ollama real ni con ningún modelo: responde lo que cada prueba le programe.
//
// Cada prueba usa una formación de nombre único, y el comportamiento se asocia
// a ese nombre (la línea «Formación: …» del texto que recibe), así que varias
// pruebas no se pisan. Escucha en 127.0.0.1, por defecto en el 11436: nunca en
// el 11434 (el Ollama del equipo) ni en el 11435 (el de Compose).
//
//   POST /api/chat                      como Ollama (`message.content`)
//   POST /__scenario {name, mode, ms?}  programa el comportamiento de `name`
//   GET  /__calls?name=…                {count, last}: lo recibido para `name`
//   GET  /__health
//
// Modos: ok (por defecto), invalid (no es JSON), error (500), missing (404, el
// modelo no existe), slow (espera `ms` y responde como `ok`).
import { createServer } from 'node:http'

const PORT = Number(process.env.FAKE_OLLAMA_PORT ?? 11436)
const scenarios = new Map()
const calls = new Map()

const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

// Dos ideas: la primera cita L1 y la segunda cita L1 y, si existe, L2.
function okContent(user) {
  const references = [...user.matchAll(/^\[(L\d+)\]/gm)].map((m) => m[1])
  const name = /^Formación: (.*)$/m.exec(user)?.[1] ?? '?'
  return JSON.stringify({
    suggestions: [
      {
        title: `Calculadora de ${name}`,
        description: 'Una calculadora sencilla de línea de comandos.',
        expectedOutcome: 'Una herramienta que suma y resta.',
        lessons: [references[0]],
      },
      {
        title: `Conversor de ${name}`,
        description: 'Un conversor de unidades.',
        expectedOutcome: 'Un conversor que se puede ejecutar.',
        lessons: references.slice(0, 2),
      },
    ],
  })
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}'))
      } catch {
        resolve({})
      }
    })
  })
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  if (req.method === 'GET' && url.pathname === '/__health') {
    return send(res, 200, { ok: true })
  }
  if (req.method === 'GET' && url.pathname === '/__calls') {
    const list = calls.get(url.searchParams.get('name')) ?? []
    return send(res, 200, { count: list.length, last: list.at(-1) ?? null })
  }
  if (req.method === 'POST' && url.pathname === '/__scenario') {
    const { name, mode, ms } = await readBody(req)
    scenarios.set(name, { mode, ms })
    return send(res, 200, { ok: true })
  }
  if (req.method === 'POST' && url.pathname === '/api/chat') {
    const body = await readBody(req)
    const user = body.messages?.find((m) => m.role === 'user')?.content ?? ''
    const name = /^Formación: (.*)$/m.exec(user)?.[1] ?? '?'
    calls.set(name, [...(calls.get(name) ?? []), { user, body }])
    const { mode = 'ok', ms = 0 } = scenarios.get(name) ?? {}
    if (mode === 'missing') {
      return send(res, 404, { error: `model '${body.model}' not found` })
    }
    if (mode === 'error') return send(res, 500, { error: 'boom' })
    if (mode === 'slow') await new Promise((r) => setTimeout(r, ms))
    const content = mode === 'invalid' ? 'esto no es JSON' : okContent(user)
    return send(res, 200, { message: { role: 'assistant', content } })
  }
  send(res, 404, { error: 'no encontrado' })
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Ollama falso en http://127.0.0.1:${PORT}`)
})
