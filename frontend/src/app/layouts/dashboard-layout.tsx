import { useEffect, useRef } from 'react'
import { Link, Outlet, useLocation } from 'react-router'

import { Button } from '@/components/ui/button'

// Al cambiar de ruta el foco pasa al encabezado de la nueva vista; en la carga
// inicial no se mueve. Se compara con la ruta anterior (y no con «primer
// efecto»), porque `StrictMode` ejecuta los efectos dos veces al montar.
function useFocusHeadingOnNavigation() {
  const { pathname } = useLocation()
  const previous = useRef(pathname)

  useEffect(() => {
    if (previous.current !== pathname) {
      previous.current = pathname
      document.querySelector<HTMLElement>('main h1')?.focus()
    }
  }, [pathname])
}

export function DashboardLayout() {
  useFocusHeadingOnNavigation()

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center border-b px-4">
        <Link className="text-lg font-semibold" to="/">
          Nivelia
        </Link>
      </header>
      <div className="flex flex-1">
        <aside
          aria-label="Navegación principal"
          className="hidden w-60 shrink-0 border-r p-4 md:block"
          data-testid="sidebar"
        >
          <nav className="flex flex-col gap-1">
            <Button asChild variant="ghost" className="justify-start">
              <Link to="/">Mis formaciones</Link>
            </Button>
          </nav>
        </aside>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
