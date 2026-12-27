import { useRef } from 'react'
import { Link, useParams } from 'react-router'

import { PageHeading } from '@/app/page-heading'
import { Button } from '@/components/ui/button'
import { ProgressSection } from '@/features/progress/progress-view'
import { SuggestionsSection } from '@/features/suggestions/suggestions-section'

import { SyllabusEditor } from './syllabus-editor'
import { useFormationDetail } from './use-formation-detail'

// El encabezado es siempre el mismo elemento, para que conserve el foco que el
// layout le lleva al navegar mientras cambian los estados.
export function FormationDetailPage({ formationId }: { formationId: string }) {
  const { state, retry, refresh } = useFormationDetail(formationId)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const title =
    state.status === 'success'
      ? state.detail.name
      : state.status === 'notFound'
        ? 'Formación no encontrada'
        : 'Detalle de la formación'

  function handleRetry() {
    // El botón desaparece al volver a cargar: el foco pasa al encabezado.
    headingRef.current?.focus()
    retry()
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading id="formation-heading" ref={headingRef}>
        {title}
      </PageHeading>

      {state.status === 'loading' && (
        <p role="status" className="text-muted-foreground">
          Cargando la formación…
        </p>
      )}

      {state.status === 'notFound' && (
        <div className="flex flex-col items-start gap-3 rounded-lg border p-4">
          <p>La formación que buscas no existe o ya no está disponible.</p>
          <Button asChild>
            <Link to="/">Ir a Mis formaciones</Link>
          </Button>
        </div>
      )}

      {state.status === 'error' && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-lg border p-4"
        >
          <p>
            No se pudo cargar la formación. Comprueba tu conexión e inténtalo de
            nuevo.
          </p>
          <Button variant="outline" onClick={handleRetry}>
            Reintentar
          </Button>
        </div>
      )}

      {state.status === 'success' && (
        <>
          <ProgressSection
            progress={state.detail.progress}
            nextLesson={state.detail.nextLesson}
          />
          <SyllabusEditor detail={state.detail} refresh={refresh} />
          <SuggestionsSection detail={state.detail} />
        </>
      )}
    </div>
  )
}

// Cambiar de formación vuelve a montar la página, con su propio estado.
export function FormationDetailRoute() {
  const { formationId = '' } = useParams()
  return <FormationDetailPage key={formationId} formationId={formationId} />
}
