import { ApiError } from '@/lib/api/api-error'

export type TextField = 'title' | 'description'

export interface OperationFailure {
  // Errores de la API asignados a su campo.
  fields: Partial<Record<TextField, string>>
  // Aviso general: lo que no encaja en un campo, u otros fallos.
  general: string | null
  // El elemento ya no existe o está en un extremo: el detalle que se muestra
  // está desfasado y hay que volver a pedirlo.
  stale: boolean
  // No se sabe si la operación llegó a aplicarse.
  uncertain: boolean
}

export const UNCERTAIN_MESSAGE =
  'No sabemos si el cambio se guardó. Vuelve a cargar el temario para comprobarlo antes de intentarlo de nuevo.'
export const STALE_MESSAGE =
  'El temario había cambiado y se ha vuelto a cargar. Revisa el resultado e inténtalo de nuevo.'
const NOT_FOUND_MESSAGE =
  'Ese elemento ya no existe. Se ha vuelto a cargar el temario.'
const REJECTED_MESSAGE =
  'No se pudo guardar el cambio. Revisa los datos e inténtalo de nuevo.'
const COMPLETION_REJECTED_MESSAGE =
  'No se pudo cambiar el estado de la lección. El cambio no se aplicó.'
const UNEXPECTED_MESSAGE =
  'No se pudo completar la operación por un error inesperado. Inténtalo de nuevo.'

// Texto fijo por campo, que resume su regla; nunca el texto técnico de la API.
const FIELD_MESSAGES: Record<TextField, string> = {
  title:
    'El título no es válido: es obligatorio y puede tener hasta 200 caracteres.',
  description: 'La descripción no es válida.',
}

// Los mensajes del `ValidationPipe` y del *guard* empiezan por la clave del
// campo (`title should not be empty`, `description must be a string`).
function fieldOf(message: string): TextField | null {
  const first = message.split(' ', 1)[0]
  return first === 'title' || first === 'description' ? first : null
}

export function toOperationFailure(error: unknown): OperationFailure {
  const none: OperationFailure['fields'] = {}
  if (!(error instanceof ApiError)) {
    return {
      fields: none,
      general: UNEXPECTED_MESSAGE,
      stale: false,
      uncertain: false,
    }
  }
  switch (error.kind) {
    case 'uncertain':
      return {
        fields: none,
        general: UNCERTAIN_MESSAGE,
        stale: false,
        uncertain: true,
      }
    case 'config':
      return {
        fields: none,
        general: 'La aplicación no está configurada para conectar con la API.',
        stale: false,
        uncertain: false,
      }
    case 'rejected': {
      if (error.status === 404) {
        return {
          fields: none,
          general: NOT_FOUND_MESSAGE,
          stale: true,
          uncertain: false,
        }
      }
      if (error.status === 409) {
        return {
          fields: none,
          general: STALE_MESSAGE,
          stale: true,
          uncertain: false,
        }
      }
      if (error.status === 413) {
        return {
          fields: none,
          general: 'Los datos son demasiado grandes para enviarlos.',
          stale: false,
          uncertain: false,
        }
      }
      if (error.status !== 400) {
        return {
          fields: none,
          general: REJECTED_MESSAGE,
          stale: false,
          uncertain: false,
        }
      }
      const fields: OperationFailure['fields'] = {}
      let unmatched = error.messages.length === 0
      for (const message of error.messages) {
        const field = fieldOf(message)
        if (field) {
          fields[field] = FIELD_MESSAGES[field]
        } else {
          unmatched = true
        }
      }
      return {
        fields,
        general: unmatched ? REJECTED_MESSAGE : null,
        stale: false,
        uncertain: false,
      }
    }
    default:
      return {
        fields: none,
        general: UNEXPECTED_MESSAGE,
        stale: false,
        uncertain: false,
      }
  }
}

// Marcar o desmarcar una lección. Un `404` se trata como en el resto del
// temario (avisa y recarga). Cualquier otro `4xx` es un rechazo de la API: el
// cambio no se aplicó. Un fallo de red, el tiempo límite, cualquier `5xx` u otra
// respuesta inesperada son un resultado incierto, que no afirma que no se guardó.
export function toCompletionFailure(error: unknown): OperationFailure {
  if (
    error instanceof ApiError &&
    error.kind === 'rejected' &&
    error.status !== 404
  ) {
    return {
      fields: {},
      general: COMPLETION_REJECTED_MESSAGE,
      stale: false,
      uncertain: false,
    }
  }
  return toOperationFailure(error)
}
