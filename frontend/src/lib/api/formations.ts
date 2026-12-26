import { ApiError } from './api-error'
import { request } from './http'
import {
  parseProgressSummary,
  type NextLesson,
  type Progress,
} from './progress'

export const FORMATION_TYPES = [
  'COURSE',
  'SPECIALIZED_PROGRAM',
  'DIPLOMA',
  'MASTERS',
  'DOCTORATE',
  'SELF_STUDY_PATH',
  'OTHER',
] as const

export type FormationType = (typeof FORMATION_TYPES)[number]

// Un elemento del listado: solo los campos que usa la interfaz (el resto de la
// respuesta se ignora), con el avance y la próxima lección de la formación.
export interface Formation {
  id: string
  name: string
  type: FormationType
  category: string | null
  institution: string | null
  url: string | null
  progress: Progress
  nextLesson: NextLesson | null
}

export interface CreateFormationInput {
  name: string
  type: FormationType
  category: string | null
  institution: string | null
  url: string | null
}

const isTextOrNull = (value: unknown): value is string | null =>
  value === null || typeof value === 'string'

function parseFormation(item: unknown): Formation {
  if (typeof item !== 'object' || item === null || Array.isArray(item)) {
    throw new ApiError('invalid')
  }
  const { id, name, type, category, institution, url, progress, nextLesson } =
    item as Record<string, unknown>
  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    typeof type !== 'string' ||
    !(FORMATION_TYPES as readonly string[]).includes(type) ||
    !isTextOrNull(category) ||
    !isTextOrNull(institution) ||
    !isTextOrNull(url)
  ) {
    throw new ApiError('invalid')
  }
  return {
    id,
    name,
    type: type as FormationType,
    category,
    institution,
    url,
    ...parseProgressSummary(progress, nextLesson),
  }
}

// Un elemento incompatible invalida todo el listado: nunca se devuelve una
// lista parcial.
export function parseFormationList(data: unknown): Formation[] {
  if (!Array.isArray(data)) {
    throw new ApiError('invalid')
  }
  return data.map(parseFormation)
}

export async function readMessages(response: Response): Promise<string[]> {
  try {
    const data: unknown = await response.json()
    const message =
      typeof data === 'object' && data !== null
        ? (data as { message?: unknown }).message
        : undefined
    if (typeof message === 'string') {
      return [message]
    }
    if (Array.isArray(message)) {
      return message.filter((m): m is string => typeof m === 'string')
    }
  } catch {
    // Cuerpo ausente o que no es JSON.
  }
  return []
}

export function listFormations(signal?: AbortSignal): Promise<Formation[]> {
  return request('/formations', { method: 'GET', signal }, async (response) => {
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
    return parseFormationList(data)
  })
}

// Un 201 es éxito y no se lee el cuerpo: el listado vuelve a pedir los datos.
export function createFormation(input: CreateFormationInput): Promise<void> {
  return request(
    '/formations',
    { method: 'POST', body: input },
    async (response) => {
      if (response.status === 201) {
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
    },
  )
}
