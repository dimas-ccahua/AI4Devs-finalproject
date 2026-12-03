import {
  FORMATION_TYPES,
  type CreateFormationInput,
  type FormationType,
} from '@/lib/api/formations'

// Reglas del backend (`CreateFormationDto` y `validators/`) replicadas a
// propósito: no hay paquete compartido. La API sigue siendo la autoridad.

export type FormField = 'name' | 'type' | 'category' | 'institution' | 'url'

export interface FormValues {
  name: string
  type: FormationType | ''
  category: string
  institution: string
  url: string
}

export type FormErrors = Partial<Record<FormField, string>>

export type ValidationResult =
  { ok: true; body: CreateFormationInput } | { ok: false; errors: FormErrors }

export const FIELD_ORDER: FormField[] = [
  'name',
  'type',
  'category',
  'institution',
  'url',
]

const LIMITS = { name: 200, category: 100, institution: 150, url: 2048 }
const LABELS = {
  name: 'El nombre',
  category: 'La categoría',
  institution: 'La institución',
  url: 'La URL',
}

const NULL_CHARACTER = String.fromCharCode(0)
// Con `u`, un par suplente válido es un solo punto de código y no coincide.
const LONE_SURROGATE = /\p{Surrogate}/u
const SCHEME_AND_HOST = /^https?:\/\/[^/\\?#]/i
const SPACE_OR_CONTROL = /[\s\p{Cc}]/u
// Hosts cuyo análisis puede diferir entre el navegador y la API.
const ANALYZER_DEPENDENT = /[^\p{ASCII}]|%|xn--/iu

export const URL_ERROR =
  'Introduce una URL que empiece por http:// o https://, con servidor y sin usuario ni contraseña.'

function textError(
  field: keyof typeof LIMITS,
  value: string,
): string | undefined {
  if (value.includes(NULL_CHARACTER) || LONE_SURROGATE.test(value)) {
    return `${LABELS[field]} contiene caracteres no admitidos.`
  }
  if ([...value].length > LIMITS[field]) {
    return `${LABELS[field]} no puede superar ${LIMITS[field]} caracteres.`
  }
  return undefined
}

function hasCredentials(userinfo: string): boolean {
  // `https://@host` y `https://:@host` no tienen usuario ni contraseña.
  return userinfo !== '' && userinfo !== ':'
}

// `value` ya está recortado y no está vacío.
export function isAcceptableUrl(value: string): boolean {
  if (!SCHEME_AND_HOST.test(value) || SPACE_OR_CONTROL.test(value)) {
    return false
  }
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    // El navegador no analiza la URL. Solo si su servidor depende del
    // analizador (no ASCII, `%`, `xn--`) se deja decidir a la API, y aun así
    // se comprueban las credenciales sobre el texto.
    const authority = value.replace(/^https?:\/\//i, '').split(/[/\\?#]/, 1)[0]
    if (!ANALYZER_DEPENDENT.test(authority)) {
      return false
    }
    const at = authority.lastIndexOf('@')
    return at < 0 || !hasCredentials(authority.slice(0, at))
  }
  return parsed.username === '' && parsed.password === ''
}

export function validateFormation(values: FormValues): ValidationResult {
  const errors: FormErrors = {}

  const name = values.name.trim()
  if (name === '') {
    errors.name = 'El nombre es obligatorio.'
  } else {
    errors.name = textError('name', name)
  }

  if (!(FORMATION_TYPES as readonly string[]).includes(values.type)) {
    errors.type = 'Selecciona un tipo de formación.'
  }

  const optional = {} as Record<
    'category' | 'institution' | 'url',
    string | null
  >
  for (const field of ['category', 'institution', 'url'] as const) {
    const value = values[field].trim()
    optional[field] = value === '' ? null : value
    if (value !== '') {
      errors[field] = textError(field, value)
    }
  }
  if (optional.url !== null && !errors.url && !isAcceptableUrl(optional.url)) {
    errors.url = URL_ERROR
  }

  const found = FIELD_ORDER.filter((field) => errors[field])
  if (found.length > 0) {
    return {
      ok: false,
      errors: Object.fromEntries(
        found.map((f) => [f, errors[f]]),
      ) as FormErrors,
    }
  }
  return {
    ok: true,
    body: { name, type: values.type as FormationType, ...optional },
  }
}
