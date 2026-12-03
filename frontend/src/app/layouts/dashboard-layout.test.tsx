import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'

import { routes } from '@/app/router'

function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )
  return router
}

describe('DashboardLayout', () => {
  it('muestra el encabezado, la navegación y la vista activa', async () => {
    renderApp('/')

    const brand = screen.getByRole('link', { name: 'Nivelia' })
    expect(brand).toHaveAttribute('href', '/')
    expect(
      screen.getByRole('complementary', { name: 'Navegación principal' }),
    ).toBeInTheDocument()

    const navLink = screen.getByRole('link', { name: /^Mis formaciones$/ })
    expect(navLink).toHaveAttribute('href', '/')
    expect(navLink).toHaveAttribute('data-slot', 'button')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis formaciones' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Inicio')).not.toBeInTheDocument()
  })

  it('en la carga inicial no mueve el foco, tampoco con StrictMode', async () => {
    renderApp('/')
    await screen.findByRole('heading', { level: 1, name: 'Mis formaciones' })
    await waitFor(() => expect(document.body).toHaveFocus())
  })

  it('al navegar dentro de la aplicación, el foco pasa al encabezado de la vista', async () => {
    const router = renderApp('/')
    await screen.findByRole('heading', { level: 1, name: 'Mis formaciones' })

    await act(() => router.navigate('/no-existe'))
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Página no encontrada' }),
      ).toHaveFocus(),
    )

    fireEvent.click(screen.getByRole('link', { name: 'Nivelia' }))
    await screen.findByRole('heading', { level: 1, name: 'Mis formaciones' })
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Mis formaciones' }),
      ).toHaveFocus(),
    )
  })

  it('el encabezado no entra en el orden del tabulador', async () => {
    renderApp('/')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis formaciones' }),
    ).toHaveAttribute('tabindex', '-1')
  })
})
