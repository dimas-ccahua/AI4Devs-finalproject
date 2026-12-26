// Reglas del backend para títulos y descripciones del temario replicadas a
// propósito, como en `validate-formation.ts`: no hay paquete compartido y la
// API sigue siendo la autoridad.

export const TITLE_MAX = 200

export const TITLE_REQUIRED = 'El título es obligatorio.'
export const TITLE_TOO_LONG = `El título puede tener hasta ${TITLE_MAX} caracteres.`
export const TITLE_INVALID_CHARACTERS =
  'El título contiene caracteres no válidos.'
export const DESCRIPTION_INVALID_CHARACTERS =
  'La descripción contiene caracteres no válidos.'

// Con `u`, un par de suplentes válido (un emoji) es un solo punto de código y
// solo coincide un suplente suelto.
const LONE_SURROGATE = /\p{Surrogate}/u
const NULL_CHARACTER = String.fromCharCode(0)

const hasInvalidCharacters = (value: string) =>
  value.includes(NULL_CHARACTER) || LONE_SURROGATE.test(value)

export type TitleResult =
  { ok: true; value: string } | { ok: false; error: string }

// El título se recorta, no puede quedar vacío y mide hasta 200 caracteres
// Unicode (puntos de código, no unidades de almacenamiento).
export function validateTitle(raw: string): TitleResult {
  const value = raw.trim()
  if (value === '') {
    return { ok: false, error: TITLE_REQUIRED }
  }
  if (hasInvalidCharacters(value)) {
    return { ok: false, error: TITLE_INVALID_CHARACTERS }
  }
  if ([...value].length > TITLE_MAX) {
    return { ok: false, error: TITLE_TOO_LONG }
  }
  return { ok: true, value }
}

export type DescriptionResult =
  { ok: true; value: string | null } | { ok: false; error: string }

// La descripción es opcional: recortada, vacía equivale a `null`.
export function validateDescription(raw: string): DescriptionResult {
  const value = raw.trim()
  if (value === '') {
    return { ok: true, value: null }
  }
  if (hasInvalidCharacters(value)) {
    return { ok: false, error: DESCRIPTION_INVALID_CHARACTERS }
  }
  return { ok: true, value }
}
