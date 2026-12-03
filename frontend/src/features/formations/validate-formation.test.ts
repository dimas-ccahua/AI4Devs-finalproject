import { afterEach, describe, expect, it, vi } from 'vitest'

import { FORMATION_TYPES } from '@/lib/api/formations'

import { FORMATION_TYPE_LABELS } from './formation-types'
import {
  URL_ERROR,
  validateFormation,
  type FormValues,
} from './validate-formation'

const base: FormValues = {
  name: 'AI4Devs',
  type: 'COURSE',
  category: '',
  institution: '',
  url: '',
}

const check = (overrides: Partial<FormValues>) =>
  validateFormation({ ...base, ...overrides })

const errorsOf = (overrides: Partial<FormValues>) => {
  const result = check(overrides)
  return result.ok ? null : result.errors
}

const char = (code: number) => String.fromCodePoint(code)

describe('etiquetas de tipo', () => {
  it('hay una etiqueta en español para cada uno de los siete tipos', () => {
    expect(FORMATION_TYPES).toHaveLength(7)
    expect(FORMATION_TYPES.map((t) => FORMATION_TYPE_LABELS[t])).toEqual([
      'Curso',
      'Programa especializado',
      'Diplomado',
      'Maestría',
      'Doctorado',
      'Ruta de autoestudio',
      'Otro',
    ])
  })
})

describe('obligatorios y normalización', () => {
  it.each(FORMATION_TYPES)('acepta el tipo %s', (type) => {
    expect(check({ type })).toMatchObject({ ok: true, body: { type } })
  })

  it('solo obligatorios: los opcionales van a null', () => {
    expect(check({})).toEqual({
      ok: true,
      body: {
        name: 'AI4Devs',
        type: 'COURSE',
        category: null,
        institution: null,
        url: null,
      },
    })
  })

  it('recorta todos los textos y los opcionales en blanco son null', () => {
    expect(
      check({
        name: '  AI4Devs  ',
        category: ' IA ',
        institution: '   ',
        url: '  https://example.com  ',
      }),
    ).toEqual({
      ok: true,
      body: {
        name: 'AI4Devs',
        type: 'COURSE',
        category: 'IA',
        institution: null,
        url: 'https://example.com',
      },
    })
  })

  it('faltan nombre y tipo: ambos errores, en orden', () => {
    const errors = errorsOf({ name: '', type: '' })
    expect(Object.keys(errors!)).toEqual(['name', 'type'])
    expect(errors!.name).toBe('El nombre es obligatorio.')
    expect(errors!.type).toBe('Selecciona un tipo de formación.')
  })

  it.each(['   ', ' \t\n ', char(0x00a0) + char(0x3000)])(
    'el nombre en blanco (%j) es obligatorio',
    (name) => {
      expect(errorsOf({ name })?.name).toBe('El nombre es obligatorio.')
    },
  )
})

describe('longitudes en puntos de código, tras recortar', () => {
  const limits = [
    ['name', 200],
    ['category', 100],
    ['institution', 150],
    ['url', 2048],
  ] as const
  const textFor = (field: string, length: number) =>
    field === 'url'
      ? 'https://example.com/' +
        'a'.repeat(length - 'https://example.com/'.length)
      : 'a'.repeat(length)

  it.each(limits)('%s: acepta el límite %i y rechaza uno más', (field, max) => {
    expect(check({ [field]: textFor(field, max) }).ok).toBe(true)
    expect(errorsOf({ [field]: textFor(field, max + 1) })?.[field]).toContain(
      `${max} caracteres`,
    )
  })

  it.each(limits.filter(([f]) => f !== 'url'))(
    '%s: cuenta emojis de un punto de código como uno',
    (field, max) => {
      const emoji = char(0x1f600)
      expect(check({ [field]: emoji.repeat(max) }).ok).toBe(true)
      expect(errorsOf({ [field]: emoji.repeat(max + 1) })).toHaveProperty(field)
    },
  )

  it.each(limits)(
    '%s: los espacios de los extremos no cuentan para el límite',
    (field, max) => {
      const result = check({ [field]: `  ${textFor(field, max)}  ` })
      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.body[field as 'name']).toBe(textFor(field, max))
      }
    },
  )
})

describe('caracteres no almacenables', () => {
  const bad = [
    ['U+0000', 'a' + char(0) + 'b'],
    ['suplente alto suelto', 'a' + String.fromCharCode(0xd83d) + 'b'],
    ['suplente bajo suelto', 'a' + String.fromCharCode(0xde00) + 'b'],
    ['suplentes en orden inverso', String.fromCharCode(0xde00, 0xd83d)],
  ]
  it.each(bad)('%s en cada campo de texto', (_n, text) => {
    for (const field of ['name', 'category', 'institution'] as const) {
      expect(errorsOf({ [field]: text })?.[field]).toContain('no admitidos')
    }
    expect(errorsOf({ url: 'https://example.com/' + text })?.url).toContain(
      'no admitidos',
    )
  })

  it('un par suplente válido es admitido', () => {
    expect(check({ name: 'a' + char(0x1f600) + 'b' }).ok).toBe(true)
  })
})

describe('URL', () => {
  const rejected = [
    'example.com',
    'www.example.com/curso',
    'ftp://example.com',
    'javascript:alert(1)',
    'mailto:a@b.com',
    'https://',
    'https:///ruta',
    'https://?q=1',
    'https://exa mple.com',
    'https://example.com/a b',
    'https://example.com/a\tb',
    'https://user:pass@example.com',
    'https://user@example.com',
    'https://:pass@example.com',
    'HTTPS://user:pass@example.com',
    'https://example.com:99999',
    'https://[::1',
    'https://exa<mple.com',
    'https://256.256.256.256',
    'https://user:pass@a' + char(0x0870) + 'b.com',
  ]
  it.each(rejected)('rechaza %j sin enviar', (url) => {
    expect(errorsOf({ url })?.url).toBe(URL_ERROR)
  })

  const accepted = [
    'HTTPS://example.com',
    'http://localhost:8080/curso',
    'https://example.com/?mail=a@b.com',
    'https://example.com/#a@b',
    'https://@example.com',
    'https://:@example.com',
    'https://[::1]:3000/',
    'https://a' + char(0x0870) + 'b.com',
    'https://exa%20mple.com',
  ]
  it.each(accepted)('acepta %j', (url) => {
    expect(check({ url: `  ${url}  ` })).toMatchObject({
      ok: true,
      body: { url },
    })
  })
})

describe('excepción: el navegador no analiza la URL y decide la API', () => {
  // Simula Chromium, que rechaza `a<U+0870>b` en un host que Node admite.
  class ChromiumLikeURL extends URL {
    constructor(value: string | URL, base?: string | URL) {
      if (String(value).includes(char(0x0870))) {
        throw new TypeError('Invalid URL')
      }
      super(value, base)
    }
  }

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each([
    'https://a' + char(0x0870) + 'b.com',
    'https://@a' + char(0x0870) + 'b.com',
    'https://:@a' + char(0x0870) + 'b.com',
    'HTTP://a' + char(0x0870) + 'b.com/ruta?x=a@b',
  ])('envía %j', (url) => {
    vi.stubGlobal('URL', ChromiumLikeURL)
    expect(() => new URL(url)).toThrow()
    expect(check({ url })).toMatchObject({ ok: true, body: { url } })
  })

  it.each([
    'https://user:pass@a' + char(0x0870) + 'b.com',
    'https://user@a' + char(0x0870) + 'b.com',
    'https://:pass@a' + char(0x0870) + 'b.com',
  ])('con credenciales sigue bloqueada: %j', (url) => {
    vi.stubGlobal('URL', ChromiumLikeURL)
    expect(errorsOf({ url })?.url).toBe(URL_ERROR)
  })

  it('con host solo ASCII que no se analiza sigue bloqueada', () => {
    vi.stubGlobal('URL', ChromiumLikeURL)
    expect(errorsOf({ url: 'https://example.com:99999' })?.url).toBe(URL_ERROR)
    expect(errorsOf({ url: 'https://exa<mple.com' })?.url).toBe(URL_ERROR)
  })

  it.each(['https://a%20b.com:99999', 'https://xn--a.com:99999'])(
    'con host que depende del analizador se envía aunque falle: %j',
    (url) => {
      expect(check({ url })).toMatchObject({ ok: true })
    },
  )

  it('los espacios y los caracteres de control se bloquean siempre', () => {
    vi.stubGlobal('URL', ChromiumLikeURL)
    expect(errorsOf({ url: 'https://a' + char(0x0870) + 'b .com' })?.url).toBe(
      URL_ERROR,
    )
    expect(errorsOf({ url: 'https:///a' + char(0x0870) + 'b' })?.url).toBe(
      URL_ERROR,
    )
  })
})
