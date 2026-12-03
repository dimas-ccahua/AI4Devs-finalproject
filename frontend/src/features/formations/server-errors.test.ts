import { describe, expect, it } from 'vitest'

import { ApiError } from '@/lib/api/api-error'

import { toSaveFailure, UNCERTAIN_MESSAGE } from './server-errors'

const rejected = (status: number, messages: string[] = []) =>
  toSaveFailure(new ApiError('rejected', { status, messages }))

// Mensajes reales del backend (ValidationPipe y guarda de la petición).
describe('400 con campos', () => {
  it.each([
    ['name', 'name should not be empty'],
    ['name', 'name must be shorter than or equal to 200 characters'],
    ['type', 'type must be one of the following values: COURSE, DIPLOMA'],
    ['category', 'category must be a string'],
    ['institution', 'institution must be well-formed Unicode'],
    ['url', 'url must be an absolute http or https URL without credentials'],
    ['url', 'url must not be an object or array'],
  ] as const)('«%s»: %s', (field, message) => {
    const failure = rejected(400, [message])
    expect(Object.keys(failure.fields)).toEqual([field])
    expect(failure.fields[field]).toBeTruthy()
    expect(failure.fields[field]).not.toContain(message)
    expect(failure.general).toBeNull()
    expect(failure.uncertain).toBe(false)
  })

  it('varios campos a la vez, en el orden del formulario, y un solo texto por campo', () => {
    const failure = rejected(400, [
      'url must be an absolute http or https URL without credentials',
      'url must be shorter than or equal to 2048 characters',
      'type must be one of the following values: COURSE',
      'name should not be empty',
      'name must be a string',
    ])
    expect(Object.keys(failure.fields)).toEqual(['name', 'type', 'url'])
    expect(failure.general).toBeNull()
  })

  it('un mensaje de texto, no de lista', () => {
    expect(
      Object.keys(rejected(400, ['name should not be empty']).fields),
    ).toEqual(['name'])
  })
})

describe('400 sin campo reconocible', () => {
  it.each([
    'property foo should not exist',
    'property __proto__ should not exist',
    'request body must be a JSON object',
    'Unexpected token } in JSON at position 5',
    'nameless should not be empty',
  ])('%s → aviso general', (message) => {
    const failure = rejected(400, [message])
    expect(failure.fields).toEqual({})
    expect(failure.general).toBeTruthy()
    expect(failure.general).not.toContain(message)
  })

  it('sin mensajes → aviso general', () => {
    expect(rejected(400).general).toBeTruthy()
  })

  it('mezcla: el campo y además un aviso general', () => {
    const failure = rejected(400, [
      'name should not be empty',
      'property x should not exist',
    ])
    expect(Object.keys(failure.fields)).toEqual(['name'])
    expect(failure.general).toBeTruthy()
  })
})

describe('otros fallos', () => {
  it.each([413, 415, 404, 422])(
    'el estado %i da un aviso general sin campos',
    (status) => {
      const failure = rejected(status, [
        'name should not be empty',
        'Payload too large',
      ])
      expect(failure.fields).toEqual({})
      expect(failure.general).toBeTruthy()
      expect(failure.uncertain).toBe(false)
      expect(failure.general).not.toMatch(/payload|name should/i)
    },
  )

  it('resultado incierto (sin respuesta, tiempo límite o 5xx)', () => {
    for (const status of [undefined, 500, 502]) {
      const failure = toSaveFailure(new ApiError('uncertain', { status }))
      expect(failure).toEqual({
        fields: {},
        general: UNCERTAIN_MESSAGE,
        uncertain: true,
      })
    }
  })

  it('falta de configuración', () => {
    const failure = toSaveFailure(new ApiError('config'))
    expect(failure.uncertain).toBe(false)
    expect(failure.general).toContain('configurad')
  })

  it('un error que no es ApiError', () => {
    const failure = toSaveFailure(new Error('boom'))
    expect(failure.general).toBeTruthy()
    expect(failure.general).not.toContain('boom')
  })
})
