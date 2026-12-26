import { describe, expect, it } from 'vitest'

import {
  DESCRIPTION_INVALID_CHARACTERS,
  TITLE_INVALID_CHARACTERS,
  TITLE_REQUIRED,
  TITLE_TOO_LONG,
  validateDescription,
  validateTitle,
} from './validate-syllabus'

const char = (code: number) => String.fromCodePoint(code)

describe('validateTitle', () => {
  it('recorta los espacios iniciales y finales', () => {
    expect(validateTitle('  Módulo 1  ')).toEqual({
      ok: true,
      value: 'Módulo 1',
    })
  })

  it.each(['', '   ', '\t\n', char(0xa0), char(0xfeff), char(0x3000)])(
    'rechaza vacío o solo espacios (%j)',
    (value) => {
      expect(validateTitle(value)).toEqual({ ok: false, error: TITLE_REQUIRED })
    },
  )

  it('admite 200 caracteres y rechaza 201', () => {
    expect(validateTitle('a'.repeat(200)).ok).toBe(true)
    expect(validateTitle('a'.repeat(201))).toEqual({
      ok: false,
      error: TITLE_TOO_LONG,
    })
  })

  it('cuenta caracteres Unicode, no unidades de almacenamiento', () => {
    expect(validateTitle(char(0x1f600).repeat(200)).ok).toBe(true)
    expect(validateTitle(char(0x1f600).repeat(201)).ok).toBe(false)
    // Un selector de variación cuenta como un carácter.
    expect(validateTitle(`a${char(0xfe0f)}`.repeat(100)).ok).toBe(true)
    expect(validateTitle(`a${char(0xfe0f)}`.repeat(101)).ok).toBe(false)
  })

  it('mide la longitud tras recortar', () => {
    expect(validateTitle(`  ${'a'.repeat(200)}  `).ok).toBe(true)
  })

  it('rechaza el carácter nulo y los suplentes sueltos', () => {
    for (const bad of [
      `a${char(0)}b`,
      `a${String.fromCharCode(0xd800)}b`,
      `a${String.fromCharCode(0xdc00)}b`,
    ]) {
      expect(validateTitle(bad)).toEqual({
        ok: false,
        error: TITLE_INVALID_CHARACTERS,
      })
    }
  })

  it('admite Unicode válido', () => {
    expect(validateTitle('Módulo — 日本語 😀').ok).toBe(true)
  })
})

describe('validateDescription', () => {
  it.each(['', '   ', '\n\t '])('%j equivale a null', (value) => {
    expect(validateDescription(value)).toEqual({ ok: true, value: null })
  })

  it('recorta y conserva los saltos de línea intermedios', () => {
    expect(validateDescription('  línea 1\n\nlínea 2  ')).toEqual({
      ok: true,
      value: 'línea 1\n\nlínea 2',
    })
  })

  it('no tiene máximo propio', () => {
    expect(validateDescription('a'.repeat(50_000)).ok).toBe(true)
  })

  it('rechaza el carácter nulo y los suplentes sueltos', () => {
    for (const bad of [`a${char(0)}b`, `a${String.fromCharCode(0xd800)}b`]) {
      expect(validateDescription(bad)).toEqual({
        ok: false,
        error: DESCRIPTION_INVALID_CHARACTERS,
      })
    }
  })

  it('admite Unicode válido', () => {
    expect(validateDescription('Subtítulo 😀 日本語').ok).toBe(true)
  })
})
