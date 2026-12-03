import { ApiError } from '@/lib/api/api-error'

import {
  FIELD_ORDER,
  type FormErrors,
  type FormField,
} from './validate-formation'

export interface SaveFailure {
  // Errores de la API asignados a su campo, en el orden del formulario.
  fields: FormErrors
  // Aviso general: lo que no encaja en un campo, u otros fallos.
  general: string | null
  // No se sabe si la formación llegó a crearse.
  uncertain: boolean
}

export const UNCERTAIN_MESSAGE =
  'No sabemos si la formación se guardó. Consulta «Mis formaciones» antes de volver a intentarlo; puede tardar en aparecer.'

const GENERAL_REJECTED =
  'No se pudo guardar la formación. Revisa los datos e inténtalo de nuevo.'
const GENERAL_UNEXPECTED =
  'No se pudo guardar la formación por un error inesperado. Inténtalo de nuevo.'

// Texto fijo por campo, que resume su regla; nunca el texto técnico de la API.
const FIELD_MESSAGES: Record<FormField, string> = {
  name: 'El nombre no es válido: es obligatorio y puede tener hasta 200 caracteres.',
  type: 'Selecciona un tipo de formación válido.',
  category: 'La categoría no es válida: puede tener hasta 100 caracteres.',
  institution: 'La institución no es válida: puede tener hasta 150 caracteres.',
  url: 'La URL no es válida: debe empezar por http:// o https://, sin usuario ni contraseña, y tener hasta 2048 caracteres.',
}

// Los mensajes del `ValidationPipe` y de la guarda empiezan por la clave del
// campo (`name should not be empty`, `url must be…`).
function fieldOf(message: string): FormField | null {
  const first = message.split(' ', 1)[0]
  return (FIELD_ORDER as string[]).includes(first) ? (first as FormField) : null
}

export function toSaveFailure(error: unknown): SaveFailure {
  const none: FormErrors = {}
  if (!(error instanceof ApiError)) {
    return { fields: none, general: GENERAL_UNEXPECTED, uncertain: false }
  }
  switch (error.kind) {
    case 'uncertain':
      return { fields: none, general: UNCERTAIN_MESSAGE, uncertain: true }
    case 'config':
      return {
        fields: none,
        general: 'La aplicación no está configurada para conectar con la API.',
        uncertain: false,
      }
    case 'rejected': {
      if (error.status === 413) {
        return {
          fields: none,
          general: 'Los datos son demasiado grandes para enviarlos.',
          uncertain: false,
        }
      }
      if (error.status !== 400) {
        return { fields: none, general: GENERAL_REJECTED, uncertain: false }
      }
      const matched = new Set<FormField>()
      let unmatched = error.messages.length === 0
      for (const message of error.messages) {
        const field = fieldOf(message)
        if (field) {
          matched.add(field)
        } else {
          unmatched = true
        }
      }
      const fields: FormErrors = {}
      for (const field of FIELD_ORDER) {
        if (matched.has(field)) {
          fields[field] = FIELD_MESSAGES[field]
        }
      }
      return {
        fields,
        general: unmatched ? GENERAL_REJECTED : null,
        uncertain: false,
      }
    }
    default:
      return { fields: none, general: GENERAL_UNEXPECTED, uncertain: false }
  }
}
