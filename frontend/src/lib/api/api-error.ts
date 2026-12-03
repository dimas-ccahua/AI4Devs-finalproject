// Fallos del cliente HTTP. `kind` distingue lo que el usuario puede hacer:
// - config: falta `VITE_API_URL`; no se envió nada.
// - rejected: la API respondió con un `4xx`; `messages` son sus textos.
// - uncertain: sin respuesta, tiempo límite, `5xx` u otro estado; no se sabe
//   si la API llegó a procesar la petición.
// - invalid: la respuesta del listado no tiene la estructura esperada.
export type ApiErrorKind = 'config' | 'rejected' | 'uncertain' | 'invalid'

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status?: number
  readonly messages: string[]

  constructor(
    kind: ApiErrorKind,
    options: { status?: number; messages?: string[] } = {},
  ) {
    super(`API ${kind}${options.status ? ` (${options.status})` : ''}`)
    this.name = 'ApiError'
    this.kind = kind
    this.status = options.status
    this.messages = options.messages ?? []
  }
}
