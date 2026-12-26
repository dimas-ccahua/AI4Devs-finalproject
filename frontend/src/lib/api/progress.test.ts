import { describe, expect, it } from 'vitest'

import { ApiError } from './api-error'
import { parseProgress, parseProgressSummary } from './progress'

const progress = (
  totalLessons: number,
  completedLessons: number,
  percentage: number | null,
) => ({ totalLessons, completedLessons, percentage })

const next = {
  id: 'l2',
  title: 'Hooks',
  blockId: 'b1',
  blockTitle: 'Fundamentos',
}

const invalid = (action: () => unknown) =>
  expect(action).toThrow(expect.objectContaining({ kind: 'invalid' }))

describe('parseProgress', () => {
  // Los porcentajes del cálculo acordado: entero redondeado hacia abajo, y
  // `null` si no hay lecciones.
  it.each([
    [0, 0, null],
    [3, 0, 0],
    [3, 1, 33],
    [3, 2, 66],
    [3, 3, 100],
    [10, 4, 40],
    [200, 199, 99],
    [200, 1, 0],
    [1, 1, 100],
  ])('admite %i lecciones y %i completadas con %s', (total, done, pct) => {
    expect(parseProgress(progress(total, done, pct))).toEqual(
      progress(total, done, pct),
    )
  })

  it.each([
    ['más completadas que el total', progress(2, 3, 100)],
    ['completadas con total cero', progress(0, 5, 50)],
    ['completadas con total cero y porcentaje nulo', progress(0, 1, null)],
    ['porcentaje con total cero', progress(0, 0, 0)],
    ['porcentaje 100 con total cero', progress(0, 0, 100)],
    ['porcentaje nulo con lecciones', progress(3, 1, null)],
    ['porcentaje nulo con todas completadas', progress(3, 3, null)],
    ['porcentaje redondeado hacia arriba (1 de 3: 34)', progress(3, 1, 34)],
    ['porcentaje redondeado al más cercano (2 de 3: 67)', progress(3, 2, 67)],
    ['199 de 200 como 100', progress(200, 199, 100)],
    ['porcentaje menor que el calculado (4 de 10: 39)', progress(10, 4, 39)],
    ['porcentaje mayor que el calculado (4 de 10: 41)', progress(10, 4, 41)],
    ['100 sin todas completadas', progress(4, 3, 100)],
    ['todas completadas con menos de 100', progress(4, 4, 99)],
    ['0 con alguna completada', progress(4, 1, 0)],
  ])('rechaza %s', (_name, value) => {
    invalid(() => parseProgress(value))
  })

  it('sigue rechazando tipos y rangos incorrectos', () => {
    invalid(() => parseProgress(null))
    invalid(() => parseProgress(progress(-1, 0, 0)))
    invalid(() => parseProgress(progress(2.5, 0, 0)))
    invalid(() => parseProgress({ ...progress(2, 1, 50), percentage: '50' }))
    invalid(() => parseProgress(progress(1, 1, 101)))
  })

  it('no impone nada sobre campos adicionales', () => {
    expect(parseProgress({ ...progress(3, 1, 33), extra: true })).toEqual(
      progress(3, 1, 33),
    )
  })
})

describe('parseProgressSummary', () => {
  it('con lecciones pendientes admite una próxima lección', () => {
    expect(parseProgressSummary(progress(3, 1, 33), next)).toEqual({
      progress: progress(3, 1, 33),
      nextLesson: next,
    })
  })

  it.each([
    ['sin ninguna completada', progress(3, 0, 0)],
    ['con la mayoría completada', progress(200, 199, 99)],
  ])('%s: admite la próxima lección', (_name, value) => {
    expect(parseProgressSummary(value, next).nextLesson).toEqual(next)
  })

  it.each([
    ['todas completadas (100 %)', progress(3, 3, 100)],
    ['sin lecciones', progress(0, 0, null)],
    ['una sola lección completada', progress(1, 1, 100)],
  ])('%s: admite que no haya próxima lección', (_name, value) => {
    expect(parseProgressSummary(value, null).nextLesson).toBeNull()
  })

  it.each([
    ['todas completadas (100 %)', progress(3, 3, 100)],
    ['sin lecciones', progress(0, 0, null)],
  ])('%s: rechaza una próxima lección que no corresponde', (_name, value) => {
    invalid(() => parseProgressSummary(value, next))
  })

  it('rechaza un avance incoherente aunque la próxima lección sea válida', () => {
    invalid(() => parseProgressSummary(progress(2, 3, 100), null))
    invalid(() => parseProgressSummary(progress(3, 1, 50), next))
  })

  it('rechaza una próxima lección con estructura incorrecta', () => {
    invalid(() => parseProgressSummary(progress(3, 1, 33), { id: 'l' }))
    invalid(() => parseProgressSummary(progress(3, 1, 33), 'Hooks'))
  })

  it('lanza siempre un ApiError', () => {
    expect(() => parseProgressSummary(progress(3, 3, 100), next)).toThrow(
      ApiError,
    )
  })
})
