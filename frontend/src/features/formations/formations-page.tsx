import { useRef } from 'react'
import { Link } from 'react-router'

import { PageHeading } from '@/app/page-heading'
import { Button } from '@/components/ui/button'
import type { Formation } from '@/lib/api/formations'

import { ProgressSummary } from '@/features/progress/progress-view'

import { FORMATION_TYPE_LABELS } from './formation-types'
import { useFormations } from './use-formations'

// Solo se enlazan `http` y `https`, sin distinguir mayúsculas.
const HTTP_URL = /^https?:\/\//i

function AddFormationLink() {
  return (
    <Button asChild>
      <Link to="/formations/new">Añadir formación</Link>
    </Button>
  )
}

function FormationItem({ formation }: { formation: Formation }) {
  return (
    <li className="flex flex-col gap-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-medium">
          <Link
            className="underline-offset-4 hover:underline"
            to={`/formations/${encodeURIComponent(formation.id)}`}
          >
            {formation.name}
          </Link>
        </h2>
        <span className="rounded-full border px-2 py-0.5 text-xs">
          {FORMATION_TYPE_LABELS[formation.type]}
        </span>
      </div>
      <dl className="text-muted-foreground flex flex-col gap-1 text-sm">
        {formation.institution && (
          <div className="flex gap-2">
            <dt>Institución o plataforma:</dt>
            <dd>{formation.institution}</dd>
          </div>
        )}
        {formation.category && (
          <div className="flex gap-2">
            <dt>Categoría:</dt>
            <dd>{formation.category}</dd>
          </div>
        )}
      </dl>
      <ProgressSummary
        progress={formation.progress}
        nextLesson={formation.nextLesson}
      />
      {formation.url && HTTP_URL.test(formation.url) && (
        <a
          className="w-fit text-sm underline underline-offset-4"
          href={formation.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver formación original
        </a>
      )}
    </li>
  )
}

export function FormationsPage() {
  const [state, retry] = useFormations()
  const headingRef = useRef<HTMLHeadingElement>(null)

  const isEmpty = state.status === 'success' && state.formations.length === 0

  function handleRetry() {
    // El botón desaparece al volver a cargar: el foco pasa al encabezado.
    headingRef.current?.focus()
    retry()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeading ref={headingRef}>Mis formaciones</PageHeading>
        {!isEmpty && <AddFormationLink />}
      </div>

      {state.status === 'loading' && (
        <p role="status" className="text-muted-foreground">
          Cargando formaciones…
        </p>
      )}

      {state.status === 'error' && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-lg border p-4"
        >
          <p>
            No se pudieron cargar las formaciones. Comprueba tu conexión e
            inténtalo de nuevo.
          </p>
          <Button variant="outline" onClick={handleRetry}>
            Reintentar
          </Button>
        </div>
      )}

      {isEmpty && (
        <div className="flex flex-col items-start gap-3 rounded-lg border p-4">
          <p>Aún no has añadido ninguna formación.</p>
          <AddFormationLink />
        </div>
      )}

      {state.status === 'success' && state.formations.length > 0 && (
        <ul className="flex flex-col gap-3">
          {state.formations.map((formation) => (
            <FormationItem key={formation.id} formation={formation} />
          ))}
        </ul>
      )}
    </div>
  )
}
