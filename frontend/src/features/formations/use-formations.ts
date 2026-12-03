import { useCallback, useEffect, useState } from 'react'

import { listFormations, type Formation } from '@/lib/api/formations'

export type FormationsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; formations: Formation[] }

// Carga el listado al montarse y al reintentar. Al desmontarse cancela la
// petición e ignora su resultado, sin tratar la cancelación como un error.
export function useFormations(): [FormationsState, () => void] {
  const [state, setState] = useState<FormationsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    listFormations(controller.signal).then(
      (formations) => {
        if (!controller.signal.aborted) {
          setState({ status: 'success', formations })
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setState({ status: 'error' })
        }
      },
    )
    return () => controller.abort()
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((current) => current + 1)
  }, [])

  return [state, retry]
}
