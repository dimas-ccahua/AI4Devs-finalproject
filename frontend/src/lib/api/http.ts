import { ApiError } from './api-error'
import { getApiBaseUrl, getTimeoutMs } from './config'

interface RequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  // Cancelación del llamador (p. ej. al desmontar la vista). Se relanza como
  // `AbortError`, sin convertirla en `ApiError`.
  signal?: AbortSignal
  // Espera máxima de esta petición. Por defecto, `VITE_API_TIMEOUT_MS`.
  timeoutMs?: number
}

// Envía la petición con el tiempo límite de `VITE_API_TIMEOUT_MS`, que cubre
// la respuesta y la lectura de lo que devuelve `handle`. No hay reintentos.
export async function request<T>(
  path: string,
  { method, body, signal, timeoutMs }: RequestOptions,
  handle: (response: Response) => Promise<T>,
): Promise<T> {
  const baseUrl = getApiBaseUrl()
  if (!baseUrl) {
    console.error(
      'Falta VITE_API_URL: copia frontend/.env.example a frontend/.env',
    )
    throw new ApiError('config')
  }

  signal?.throwIfAborted()

  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(),
    timeoutMs ?? getTimeoutMs(),
  )
  const forwardAbort = () => controller.abort()
  signal?.addEventListener('abort', forwardAbort)

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers:
        body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
    return await handle(response)
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }
    if (signal?.aborted) {
      throw error
    }
    // Sin respuesta (red caída, conexión cortada) o tiempo límite.
    throw new ApiError('uncertain')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', forwardAbort)
  }
}
