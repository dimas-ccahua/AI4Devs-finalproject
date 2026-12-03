import { useEffect } from 'react'
import { useRouteError } from 'react-router'

// Pantalla para un fallo al mostrar una vista. Sin detalles técnicos en
// pantalla; el error va a la consola. Es un enlace normal (recarga la página)
// porque, si la vista que falla es `/`, una navegación interna no reiniciaría
// la ruta.
export function RouteErrorPage() {
  const error = useRouteError()

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex min-h-svh flex-col items-start gap-4 p-6">
      <h1 className="text-2xl font-semibold">Algo ha fallado</h1>
      <p className="text-muted-foreground">No se pudo mostrar esta página.</p>
      <a className="underline underline-offset-4" href="/">
        Ir a Mis formaciones
      </a>
    </main>
  )
}
