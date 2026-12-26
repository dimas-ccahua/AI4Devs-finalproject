import { ApiError } from './api-error'

// Avance de una formación y su próxima lección, como los devuelve la API. El
// porcentaje es `null` si la formación no tiene lecciones.
export interface Progress {
  totalLessons: number
  completedLessons: number
  percentage: number | null
}

export interface NextLesson {
  id: string
  title: string
  blockId: string
  blockTitle: string
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0

// El porcentaje acordado (spec `progress`): el entero que resulta de redondear
// hacia abajo `completadas × 100 / total`, o `null` si no hay lecciones.
const expectedPercentage = (total: number, completed: number) =>
  total === 0 ? null : Math.floor((completed * 100) / total)

// Una estructura que no es la esperada invalida toda la respuesta: nunca se
// devuelve un avance vacío ni parcial. Tampoco una respuesta internamente
// incoherente: más completadas que el total, o un porcentaje que no es el del
// cálculo acordado. No añade requisitos al contrato: solo rechaza lo que el
// propio cálculo de la API no puede producir.
export function parseProgress(data: unknown): Progress {
  if (!isRecord(data)) throw new ApiError('invalid')
  const { totalLessons, completedLessons, percentage } = data
  if (
    !isCount(totalLessons) ||
    !isCount(completedLessons) ||
    !(percentage === null || (isCount(percentage) && percentage <= 100))
  ) {
    throw new ApiError('invalid')
  }
  if (
    completedLessons > totalLessons ||
    percentage !== expectedPercentage(totalLessons, completedLessons)
  ) {
    throw new ApiError('invalid')
  }
  return { totalLessons, completedLessons, percentage }
}

export function parseNextLesson(data: unknown): NextLesson | null {
  if (data === null) return null
  if (!isRecord(data)) throw new ApiError('invalid')
  const { id, title, blockId, blockTitle } = data
  if (
    typeof id !== 'string' ||
    typeof title !== 'string' ||
    typeof blockId !== 'string' ||
    typeof blockTitle !== 'string'
  ) {
    throw new ApiError('invalid')
  }
  return { id, title, blockId, blockTitle }
}

// El avance y la próxima lección de una misma respuesta. Si todas las lecciones
// están completadas (o no hay ninguna), no queda ninguna pendiente y no puede
// haber próxima lección.
export function parseProgressSummary(
  progressData: unknown,
  nextLessonData: unknown,
): { progress: Progress; nextLesson: NextLesson | null } {
  const progress = parseProgress(progressData)
  const nextLesson = parseNextLesson(nextLessonData)
  if (
    nextLesson !== null &&
    progress.completedLessons === progress.totalLessons
  ) {
    throw new ApiError('invalid')
  }
  return { progress, nextLesson }
}
