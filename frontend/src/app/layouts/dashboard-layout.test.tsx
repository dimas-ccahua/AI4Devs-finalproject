import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'

import { routes } from '@/app/router'

describe('DashboardLayout', () => {
  it('muestra el encabezado, la navegación y la vista activa', async () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/'] })

    render(<RouterProvider router={router} />)

    expect(screen.getByText('Nivelia')).toBeInTheDocument()
    expect(
      screen.getByRole('complementary', { name: 'Navegación principal' }),
    ).toBeInTheDocument()

    const homeLink = screen.getByRole('link', { name: 'Inicio' })
    expect(homeLink).toHaveAttribute('href', '/')
    expect(homeLink).toHaveAttribute('data-slot', 'button')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Inicio' }),
    ).toBeInTheDocument()
  })
})
