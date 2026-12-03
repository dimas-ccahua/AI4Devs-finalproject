import { Link } from 'react-router'

import { PageHeading } from '@/app/page-heading'

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-start gap-4">
      <PageHeading>Página no encontrada</PageHeading>
      <p className="text-muted-foreground">
        La dirección que has abierto no existe.
      </p>
      <Link className="underline underline-offset-4" to="/">
        Ir a Mis formaciones
      </Link>
    </div>
  )
}
