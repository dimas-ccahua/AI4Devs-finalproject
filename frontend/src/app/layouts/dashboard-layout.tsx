import { Link, Outlet } from 'react-router'

import { Button } from '@/components/ui/button'

export function DashboardLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center border-b px-4">
        <span className="text-lg font-semibold">Nivelia</span>
      </header>
      <div className="flex flex-1">
        <aside
          aria-label="Navegación principal"
          className="hidden w-60 shrink-0 border-r p-4 md:block"
          data-testid="sidebar"
        >
          <nav className="flex flex-col gap-1">
            <Button asChild variant="ghost" className="justify-start">
              <Link to="/">Inicio</Link>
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
