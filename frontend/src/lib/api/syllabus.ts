import { ApiError } from './api-error'
import { readMessages } from './formations'
import { request } from './http'
import {
  parseProgressSummary,
  type NextLesson,
  type Progress,
} from './progress'

// Solo los campos que usa la interfaz; el resto de la respuesta se ignora. La
// API no expone la posición: el orden es el de las listas.
export interface Lesson {
  id: string
  title: string
  description: string | null
  completed: boolean
}

export interface Block {
  id: string
  title: string
  lessons: Lesson[]
}

export interface FormationDetail {
  id: string
  name: string
  progress: Progress
  nextLesson: NextLesson | null
  blocks: Block[]
}

export type MoveDirection = 'UP' | 'DOWN'

export interface LessonInput {
  title: string
  description: string | null
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function parseLesson(item: unknown): Lesson {
  if (!isRecord(item)) throw new ApiError('invalid')
  const { id, title, description, completed } = item
  if (
    typeof id !== 'string' ||
    typeof title !== 'string' ||
    !(description === null || typeof description === 'string') ||
    typeof completed !== 'boolean'
  ) {
    throw new ApiError('invalid')
  }
  return { id, title, description, completed }
}

function parseBlock(item: unknown): Block {
  if (!isRecord(item)) throw new ApiError('invalid')
  const { id, title, lessons } = item
  if (
    typeof id !== 'string' ||
    typeof title !== 'string' ||
    !Array.isArray(lessons)
  ) {
    throw new ApiError('invalid')
  }
  return { id, title, lessons: lessons.map(parseLesson) }
}

// Un elemento incompatible invalida todo el detalle: nunca se devuelve un
// temario parcial ni vacío por error.
export function parseFormationDetail(data: unknown): FormationDetail {
  if (!isRecord(data)) throw new ApiError('invalid')
  const { id, name, progress, nextLesson, blocks } = data
  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    !Array.isArray(blocks)
  ) {
    throw new ApiError('invalid')
  }
  return {
    id,
    name,
    ...parseProgressSummary(progress, nextLesson),
    blocks: blocks.map(parseBlock),
  }
}

const segment = encodeURIComponent

// Éxito si responde `success`; un `4xx` es un rechazo (con su estado y sus
// mensajes) y cualquier otra cosa, un resultado incierto. El cuerpo de éxito
// no se lee: el detalle vuelve a pedirse.
function send(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  success: number,
  body?: unknown,
): Promise<void> {
  return request(path, { method, body }, async (response) => {
    if (response.status === success) {
      void response.body?.cancel()
      return
    }
    if (response.status >= 400 && response.status < 500) {
      throw new ApiError('rejected', {
        status: response.status,
        messages: await readMessages(response),
      })
    }
    throw new ApiError('uncertain', { status: response.status })
  })
}

export function getFormationDetail(
  formationId: string,
  signal?: AbortSignal,
): Promise<FormationDetail> {
  return request(
    `/formations/${segment(formationId)}`,
    { method: 'GET', signal },
    async (response) => {
      if (!response.ok) {
        throw new ApiError(
          response.status >= 400 && response.status < 500
            ? 'rejected'
            : 'uncertain',
          { status: response.status },
        )
      }
      let data: unknown
      try {
        data = await response.json()
      } catch {
        throw new ApiError('invalid')
      }
      return parseFormationDetail(data)
    },
  )
}

export const createBlock = (formationId: string, title: string) =>
  send('POST', `/formations/${segment(formationId)}/blocks`, 201, { title })

export const updateBlock = (blockId: string, title: string) =>
  send('PATCH', `/blocks/${segment(blockId)}`, 200, { title })

export const deleteBlock = (blockId: string) =>
  send('DELETE', `/blocks/${segment(blockId)}`, 204)

export const moveBlock = (blockId: string, direction: MoveDirection) =>
  send('POST', `/blocks/${segment(blockId)}/move`, 204, { direction })

export const createLesson = (blockId: string, input: LessonInput) =>
  send('POST', `/blocks/${segment(blockId)}/lessons`, 201, input)

export const updateLesson = (lessonId: string, input: LessonInput) =>
  send('PATCH', `/lessons/${segment(lessonId)}`, 200, input)

export const deleteLesson = (lessonId: string) =>
  send('DELETE', `/lessons/${segment(lessonId)}`, 204)

export const moveLesson = (lessonId: string, direction: MoveDirection) =>
  send('POST', `/lessons/${segment(lessonId)}/move`, 204, { direction })

// Marca (`true`) o desmarca (`false`) una lección. Es idempotente.
export const setLessonCompleted = (lessonId: string, completed: boolean) =>
  send('PUT', `/lessons/${segment(lessonId)}/completion`, 200, { completed })
