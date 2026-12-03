export const DEFAULT_TIMEOUT_MS = 15_000
// Máximo que admite `setTimeout`.
const MAX_TIMEOUT_MS = 2_147_483_647

// URL base de la API sin barras finales (`//formations` no existe en la API).
// Sin valor por defecto: apuntar a un servidor que el usuario no eligió sería
// peor que mostrar un error.
export function getApiBaseUrl(): string | null {
  const value = import.meta.env.VITE_API_URL?.trim()
  return value ? value.replace(/\/+$/, '') : null
}

export function getTimeoutMs(): number {
  const raw = import.meta.env.VITE_API_TIMEOUT_MS?.trim()
  if (raw && /^\d+$/.test(raw)) {
    const value = Number(raw)
    if (value >= 1 && value <= MAX_TIMEOUT_MS) {
      return value
    }
  }
  return DEFAULT_TIMEOUT_MS
}
