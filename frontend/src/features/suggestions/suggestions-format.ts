import type { SuggestionsLimit } from '@/lib/api/suggestions'

// Cuánto falta para poder volver a pedir, a partir de `retryAfterSeconds` de la
// respuesta: «45 s», «12 min 30 s» o «1 h 29 min». Se redondea hacia arriba un
// segundo si hace falta, nunca a 0.
export function formatRemaining(seconds: number): string {
  const total = Math.max(1, Math.ceil(seconds))
  if (total < 60) return `${total} s`
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const rest = total % 60
  if (hours > 0) {
    return minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`
  }
  return rest > 0 ? `${minutes} min ${rest} s` : `${minutes} min`
}

function formatWindow(seconds: number): string {
  if (seconds % 3600 === 0) {
    const hours = seconds / 3600
    return hours === 1 ? 'por hora' : `cada ${hours} horas`
  }
  if (seconds % 60 === 0) {
    const minutes = seconds / 60
    return minutes === 1 ? 'por minuto' : `cada ${minutes} minutos`
  }
  return seconds === 1 ? 'por segundo' : `cada ${seconds} segundos`
}

// «Límite: 10 peticiones de generación por hora.» Es el máximo configurado, no
// un contador de las que quedan.
export function formatLimit({
  maxRequests,
  windowSeconds,
}: SuggestionsLimit): string {
  const requests =
    maxRequests === 1
      ? '1 petición de generación'
      : `${maxRequests} peticiones de generación`
  return `Límite: ${requests} ${formatWindow(windowSeconds)}.`
}
