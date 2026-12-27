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

function timeoutFrom(raw: string | undefined, fallback: number): number {
  const text = raw?.trim()
  if (text && /^\d+$/.test(text)) {
    const value = Number(text)
    if (value >= 1 && value <= MAX_TIMEOUT_MS) {
      return value
    }
  }
  return fallback
}

export function getTimeoutMs(): number {
  return timeoutFrom(import.meta.env.VITE_API_TIMEOUT_MS, DEFAULT_TIMEOUT_MS)
}

// Espera propia de las sugerencias con IA (HU-04): la generación en CPU tarda
// mucho más que el resto de operaciones. Debe superar la del backend (300 s):
// 15 s más, para que el backend responda primero. Valor inicial acordado el
// 2026-12-26 (se midieron 243 s con una entrada de 11 898 caracteres).
export const DEFAULT_AI_TIMEOUT_MS = 315_000

export function getAiTimeoutMs(): number {
  return timeoutFrom(import.meta.env.VITE_AI_TIMEOUT_MS, DEFAULT_AI_TIMEOUT_MS)
}
