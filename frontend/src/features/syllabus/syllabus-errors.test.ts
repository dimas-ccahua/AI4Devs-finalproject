import { describe, expect, it } from 'vitest'

import { ApiError } from '@/lib/api/api-error'

import {
  STALE_MESSAGE,
  toCompletionFailure,
  toOperationFailure,
  UNCERTAIN_MESSAGE,
} from './syllabus-errors'

const rejected = (status: number, messages: string[] = []) =>
  new ApiError('rejected', { status, messages })

describe('toOperationFailure', () => {
  it('un resultado incierto avisa y no es un elemento desfasado', () => {
    expect(toOperationFailure(new ApiError('uncertain'))).toEqual({
      fields: {},
      general: UNCERTAIN_MESSAGE,
      stale: false,
      uncertain: true,
    })
  })

  it('un 404 indica que el temario está desfasado', () => {
    const failure = toOperationFailure(rejected(404))

    expect(failure.stale).toBe(true)
    expect(failure.uncertain).toBe(false)
    expect(failure.general).toMatch(/ya no existe/)
  })

  it('un 409 indica que el temario está desfasado', () => {
    expect(toOperationFailure(rejected(409))).toMatchObject({
      stale: true,
      general: STALE_MESSAGE,
    })
  })

  it.each([
    [['title should not be empty'], ['title']],
    [['title must be shorter than or equal to 200 characters'], ['title']],
    [['description must be a string'], ['description']],
    [
      ['title should not be empty', 'description must be a string'],
      ['title', 'description'],
    ],
    [['title must not be an object or array'], ['title']],
  ])(
    'un 400 con %j asigna los campos %j, sin aviso general',
    (messages, fields) => {
      const failure = toOperationFailure(rejected(400, messages))

      expect(Object.keys(failure.fields)).toEqual(fields)
      expect(failure.general).toBeNull()
      expect(failure.stale).toBe(false)
    },
  )

  it('los textos por campo son fijos y en español, no los de la API', () => {
    const failure = toOperationFailure(
      rejected(400, ['title should not be empty']),
    )

    expect(failure.fields.title).toMatch(/título/)
    expect(failure.fields.title).not.toMatch(/should not be empty/)
  })

  it.each([
    [['property position should not exist']],
    [['request body must be a JSON object']],
    [[]],
  ])('un 400 con %j va al aviso general', (messages) => {
    const failure = toOperationFailure(rejected(400, messages))

    expect(failure.fields).toEqual({})
    expect(failure.general).not.toBeNull()
  })

  it('un 400 con un campo y otro mensaje conserva ambos', () => {
    const failure = toOperationFailure(
      rejected(400, [
        'title should not be empty',
        'property x should not exist',
      ]),
    )

    expect(Object.keys(failure.fields)).toEqual(['title'])
    expect(failure.general).not.toBeNull()
  })

  it.each([413, 415, 422])('un %i es un aviso general', (status) => {
    const failure = toOperationFailure(rejected(status))

    expect(failure.fields).toEqual({})
    expect(failure.general).not.toBeNull()
    expect(failure.stale).toBe(false)
  })

  it('la falta de configuración y los errores desconocidos son avisos generales', () => {
    expect(toOperationFailure(new ApiError('config')).general).toMatch(
      /configurad/,
    )
    expect(toOperationFailure(new Error('x')).general).not.toBeNull()
    expect(toOperationFailure('x').general).not.toBeNull()
  })
})

describe('toCompletionFailure', () => {
  it.each([400, 409, 413, 415, 422])(
    'un %i es un rechazo: el cambio no se aplicó, sin recargar ni ofrecer recargar',
    (status) => {
      const failure = toCompletionFailure(rejected(status, ['completed x']))

      expect(failure).toEqual({
        fields: {},
        general:
          'No se pudo cambiar el estado de la lección. El cambio no se aplicó.',
        stale: false,
        uncertain: false,
      })
    },
  )

  it('un 404 se trata como en el resto del temario: avisa y recarga', () => {
    expect(toCompletionFailure(rejected(404))).toEqual(
      toOperationFailure(rejected(404)),
    )
    expect(toCompletionFailure(rejected(404)).stale).toBe(true)
  })

  it.each([500, 502, 503, 504, undefined])(
    'un fallo incierto (estado %s) no afirma que no se guardó',
    (status) => {
      const failure = toCompletionFailure(new ApiError('uncertain', { status }))

      expect(failure.uncertain).toBe(true)
      expect(failure.stale).toBe(false)
      expect(failure.general).toBe(UNCERTAIN_MESSAGE)
      expect(failure.general).not.toMatch(/no se guard|no se aplic|fall/i)
    },
  )

  it('la falta de configuración y los errores desconocidos son avisos generales', () => {
    expect(toCompletionFailure(new ApiError('config')).general).toMatch(
      /configurad/,
    )
    expect(toCompletionFailure(new Error('x')).general).not.toBeNull()
  })
})
