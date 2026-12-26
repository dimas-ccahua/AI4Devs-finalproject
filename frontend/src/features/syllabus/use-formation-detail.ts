import { useCallback, useEffect, useRef, useState } from 'react'

import { ApiError } from '@/lib/api/api-error'
import { getFormationDetail, type FormationDetail } from '@/lib/api/syllabus'

export type DetailState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error' }
  | { status: 'success'; detail: FormationDetail }

// Solo un 404 es «no encontrada»; cualquier otro fallo, incluida una respuesta
// con estructura incompatible, es un error con reintento.
function toState(error: unknown): DetailState {
  return error instanceof ApiError &&
    error.kind === 'rejected' &&
    error.status === 404
    ? { status: 'notFound' }
    : { status: 'error' }
}

// Carga el detalle al montarse y al reintentar. Al desmontarse cancela la
// petición e ignora su resultado, sin tratar la cancelación como un error.
// `refresh` lo vuelve a pedir sin pasar por «cargando», para que el temario
// que se ve no desaparezca tras cada operación.
export function useFormationDetail(formationId: string) {
  const [state, setState] = useState<DetailState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getFormationDetail(formationId, controller.signal).then(
      (detail) => {
        if (!controller.signal.aborted) {
          setState({ status: 'success', detail })
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setState(toState(error))
        }
      },
    )
    return () => controller.abort()
  }, [formationId, attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((current) => current + 1)
  }, [])

  const refresh = useCallback(async () => {
    try {
      const detail = await getFormationDetail(formationId)
      if (mounted.current) {
        setState({ status: 'success', detail })
      }
    } catch (error) {
      if (mounted.current) {
        setState(toState(error))
      }
    }
  }, [formationId])

  return { state, retry, refresh }
}
