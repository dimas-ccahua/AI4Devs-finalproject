import { expect, test } from '@playwright/test'

test.describe('Layout del dashboard', () => {
  test('muestra el encabezado y el botón de navegación de shadcn/ui', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    await expect(page.getByText('Nivelia')).toBeVisible()
    const homeLink = page.getByRole('link', { name: 'Inicio' })
    await expect(homeLink).toBeVisible()
    await expect(homeLink).toHaveAttribute('data-slot', 'button')
  })

  // Comprueba que Tailwind genera y aplica sus utilidades responsive
  // (`hidden md:block`) sin depender de colores ni de medidas concretas.
  test('la barra lateral se oculta en pantallas pequeñas y se muestra en escritorio', async ({
    page,
  }) => {
    const sidebar = page.getByTestId('sidebar')

    await page.setViewportSize({ width: 375, height: 800 })
    await page.goto('/')
    await expect(sidebar).toBeHidden()

    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(sidebar).toBeVisible()
  })
})
