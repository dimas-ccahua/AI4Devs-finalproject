import { describe, expect, it } from 'vitest'

import { formatLimit, formatRemaining } from './suggestions-format'

describe('formatRemaining', () => {
  it.each([
    [1, '1 s'],
    [45, '45 s'],
    [59, '59 s'],
    [60, '1 min'],
    [61, '1 min 1 s'],
    [750, '12 min 30 s'],
    [3599, '59 min 59 s'],
    [3600, '1 h'],
    [3660, '1 h 1 min'],
    [5370, '1 h 29 min'],
    [7200, '2 h'],
  ])('%i s → %s', (seconds, expected) => {
    expect(formatRemaining(seconds)).toBe(expected)
  })

  it('redondea hacia arriba y nunca muestra 0', () => {
    expect(formatRemaining(0)).toBe('1 s')
    expect(formatRemaining(0.2)).toBe('1 s')
    expect(formatRemaining(44.1)).toBe('45 s')
  })
})

describe('formatLimit', () => {
  it.each([
    [
      { maxRequests: 10, windowSeconds: 3600 },
      'Límite: 10 peticiones de generación por hora.',
    ],
    [
      { maxRequests: 1, windowSeconds: 3600 },
      'Límite: 1 petición de generación por hora.',
    ],
    [
      { maxRequests: 5, windowSeconds: 7200 },
      'Límite: 5 peticiones de generación cada 2 horas.',
    ],
    [
      { maxRequests: 3, windowSeconds: 60 },
      'Límite: 3 peticiones de generación por minuto.',
    ],
    [
      { maxRequests: 3, windowSeconds: 90 },
      'Límite: 3 peticiones de generación cada 90 segundos.',
    ],
    [
      { maxRequests: 3, windowSeconds: 1800 },
      'Límite: 3 peticiones de generación cada 30 minutos.',
    ],
    [
      { maxRequests: 2, windowSeconds: 1 },
      'Límite: 2 peticiones de generación por segundo.',
    ],
  ])('%j', (limit, expected) => {
    expect(formatLimit(limit)).toBe(expected)
  })
})
