import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { DashboardLayout } from '@/app/layouts/dashboard-layout'
import { RouteErrorPage } from '@/app/pages/route-error-page'
import { routes } from '@/app/router'

describe('rutas', () => {
  it('una ruta desconocida muestra el mensaje y vuelve a «Mis formaciones»', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/esta/ruta/no/existe'],
    })
    render(<RouterProvider router={router} />)

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Página no encontrada',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Ir a Mis formaciones' }),
    ).toHaveAttribute('href', '/')
    // Sigue dentro del layout.
    expect(screen.getByRole('link', { name: 'Nivelia' })).toBeInTheDocument()
  })

  it('un fallo al mostrar una vista muestra el mensaje sin detalles técnicos', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const Boom = () => {
      throw new Error('detalle-tecnico-secreto')
    }
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <DashboardLayout />,
          errorElement: <RouteErrorPage />,
          children: [{ index: true, element: <Boom /> }],
        },
      ],
      { initialEntries: ['/'] },
    )
    render(<RouterProvider router={router} />)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Algo ha fallado' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Ir a Mis formaciones' }),
    ).toHaveAttribute('href', '/')
    expect(
      screen.queryByText(/detalle-tecnico-secreto/),
    ).not.toBeInTheDocument()
    consoleError.mockRestore()
  })
})
