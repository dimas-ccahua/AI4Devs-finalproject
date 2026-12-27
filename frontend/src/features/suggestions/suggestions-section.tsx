import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import type { FormationDetail } from '@/lib/api/syllabus'
import {
  getSuggestionsLimit,
  requestSuggestions,
  SuggestionsError,
  type Suggestion,
  type SuggestionsLimit,
} from '@/lib/api/suggestions'

import { formatLimit, formatRemaining } from './suggestions-format'

// Lo que muestra la sección. Cada estado que depende del temario recuerda la
// «huella» de lo que se veía al pedirlas: si cambia, la sección vuelve a `idle`.
type SuggestionsState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; suggestions: Suggestion[] }
  | { status: 'empty' }
  | { status: 'tooLarge' }
  | { status: 'failed' }
  | { status: 'unavailable' }
  | { status: 'limit'; retryAfterSeconds?: number }
  | { status: 'busy' }
  | { status: 'stale' }

// Lo que ve el usuario del temario y del marcado: si algo de esto cambia, las
// ideas ya no corresponden a lo que se ve. Se compara el contenido mostrado, no
// cada operación: una operación rechazada o que no cambia nada no las retira.
function fingerprint(detail: FormationDetail): string {
  return JSON.stringify(
    detail.blocks.map((block) => [
      block.id,
      block.title,
      block.lessons.map((lesson) => [
        lesson.id,
        lesson.title,
        lesson.description,
        lesson.completed,
      ]),
    ]),
  )
}

// Qué hace falta para poder pedir sugerencias.
function MissingLessons({ detail }: { detail: FormationDetail }) {
  return (
    <p className="text-muted-foreground">
      {detail.progress.totalLessons === 0
        ? 'Para pedir sugerencias, añade bloques y lecciones al temario y marca al menos una lección como completada.'
        : 'Para pedir sugerencias, marca al menos una lección como completada.'}
    </p>
  )
}

function Ideas({ suggestions }: { suggestions: Suggestion[] }) {
  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        {suggestions.map((suggestion, index) => (
          <li key={index} className="flex flex-col gap-2 rounded-lg border p-4">
            <h3 className="font-semibold">{suggestion.title}</h3>
            <p>{suggestion.description}</p>
            <p>
              <span className="font-medium">Resultado esperado:</span>{' '}
              {suggestion.expectedOutcome}
            </p>
            <div>
              <p className="font-medium">Lecciones que la respaldan:</p>
              <ul className="list-disc pl-5">
                {suggestion.lessons.map((lesson) => (
                  <li key={lesson.id}>
                    {lesson.title} · <span>{lesson.blockTitle}</span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      <p className="text-muted-foreground text-sm">
        Completar lecciones no demuestra dominio del tema: estas ideas son una
        sugerencia para practicar, no una evaluación.
      </p>
    </div>
  )
}

// Sección de sugerencias del detalle (spec `suggestions-ui`). Pedir ideas no
// cambia ningún dato, no se guarda nada y no hay reintento automático.
export function SuggestionsSection({ detail }: { detail: FormationDetail }) {
  const [state, setState] = useState<SuggestionsState>({ status: 'idle' })
  const current = fingerprint(detail)
  const [seen, setSeen] = useState(current)
  const currentRef = useRef(current)
  const busyRef = useRef(false)
  const controllerRef = useRef<AbortController | null>(null)
  // El límite configurado (spec `suggestions-ui`); sin él, no se muestra nada.
  const [limit, setLimit] = useState<SuggestionsLimit | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void getSuggestionsLimit(controller.signal).then((value) => {
      if (!controller.signal.aborted) setLimit(value)
    })
    return () => controller.abort()
  }, [])

  // Si cambia el temario o el marcado, se retiran las ideas y los avisos que
  // dependían de ellos. Una generación en curso no se toca aquí: su resultado
  // se descarta al llegar.
  if (seen !== current) {
    setSeen(current)
    if (state.status !== 'loading') {
      setState({ status: 'idle' })
    }
  }

  useEffect(() => {
    currentRef.current = current
  }, [current])

  // Al salir del detalle se cancela la espera y se ignora el resultado.
  useEffect(
    () => () => {
      controllerRef.current?.abort()
    },
    [],
  )

  async function ask() {
    // Una sola petición a la vez: con una en curso, la activación se ignora.
    if (busyRef.current) return
    busyRef.current = true
    const requested = currentRef.current
    const controller = new AbortController()
    controllerRef.current = controller
    setState({ status: 'loading' })

    let next: SuggestionsState
    try {
      const suggestions = await requestSuggestions(detail.id, controller.signal)
      next = { status: 'ready', suggestions }
    } catch (error) {
      if (controller.signal.aborted) {
        busyRef.current = false
        return
      }
      const kind = error instanceof SuggestionsError ? error.kind : 'failed'
      next =
        kind === 'noCompletedLessons'
          ? { status: 'empty' }
          : kind === 'tooLarge'
            ? { status: 'tooLarge' }
            : kind === 'unavailable'
              ? { status: 'unavailable' }
              : kind === 'limit'
                ? {
                    status: 'limit',
                    retryAfterSeconds:
                      error instanceof SuggestionsError
                        ? error.retryAfterSeconds
                        : undefined,
                  }
                : kind === 'busy'
                  ? { status: 'busy' }
                  : kind === 'changed'
                    ? { status: 'stale' }
                    : { status: 'failed' }
    }
    busyRef.current = false

    // Si el temario o el marcado cambiaron mientras se generaban, un resultado
    // que dependía de ellos ya no vale: se descarta y se avisa.
    const dependsOnSyllabus =
      next.status === 'ready' ||
      next.status === 'empty' ||
      next.status === 'tooLarge'
    setState(
      dependsOnSyllabus && currentRef.current !== requested
        ? { status: 'stale' }
        : next,
    )
  }

  const loading = state.status === 'loading'
  const noCompleted = detail.progress.completedLessons === 0
  const explainMissing =
    state.status === 'empty' || (noCompleted && state.status === 'idle')

  const label =
    state.status === 'ready'
      ? 'Pedir otras ideas'
      : state.status === 'idle' ||
          state.status === 'stale' ||
          state.status === 'loading'
        ? 'Pedir sugerencias'
        : 'Volver a intentarlo'

  return (
    <section
      aria-labelledby="suggestions-heading"
      className="flex flex-col gap-4"
    >
      <h2 id="suggestions-heading" className="text-xl font-semibold">
        Sugerencias de proyectos
      </h2>
      <p className="text-muted-foreground">
        Ideas de proyectos de práctica basadas en las lecciones que has
        completado. No se guardan.
      </p>

      {explainMissing && <MissingLessons detail={detail} />}

      {state.status === 'loading' && (
        <p role="status">Generando ideas… esto puede tardar.</p>
      )}

      {state.status === 'failed' && (
        <p role="alert">
          No se pudieron generar las ideas. Inténtalo de nuevo.
        </p>
      )}

      {state.status === 'unavailable' && (
        <div role="alert" className="flex flex-col gap-2">
          <p>
            Las sugerencias no están disponibles ahora: la IA local no está
            preparada. El resto de Nivelia sigue funcionando.
          </p>
          <p>
            Para prepararla, ejecuta <code>make ai-setup</code> y después{' '}
            <code>make start</code>.
          </p>
        </div>
      )}

      {state.status === 'limit' && (
        <p role="alert">
          Has alcanzado el límite de peticiones de generación.{' '}
          {state.retryAfterSeconds === undefined
            ? 'Podrás volver a intentarlo más tarde.'
            : `Podrás volver a intentarlo en ${formatRemaining(state.retryAfterSeconds)}.`}
        </p>
      )}

      {state.status === 'busy' && (
        <p role="alert">
          Ya hay una generación en curso. Espera a que termine y vuelve a
          intentarlo.
        </p>
      )}

      {state.status === 'tooLarge' && (
        <p role="alert">
          Las lecciones completadas suman demasiado contenido para enviarlas a
          la IA, y no se recorta nada. Desmarca algunas lecciones o acorta sus
          descripciones y vuelve a intentarlo.
        </p>
      )}

      {state.status === 'stale' && (
        <p role="status">
          El temario o el marcado cambiaron mientras se generaban las ideas, así
          que se descartaron. Vuelve a pedirlas.
        </p>
      )}

      {state.status === 'ready' && <Ideas suggestions={state.suggestions} />}

      {!explainMissing && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant={state.status === 'ready' ? 'outline' : 'default'}
            aria-disabled={loading}
            onClick={() => void ask()}
          >
            {label}
          </Button>
          {limit && (
            <p className="text-muted-foreground text-sm">
              {formatLimit(limit)}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
