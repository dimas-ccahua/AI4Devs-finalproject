import { createBrowserRouter, type RouteObject } from 'react-router'

import { DashboardLayout } from '@/app/layouts/dashboard-layout'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <DashboardLayout />,
    children: [
      {
        // Marcador neutro hasta implementar las vistas de HU-01.
        index: true,
        element: <h1 className="text-2xl font-semibold">Inicio</h1>,
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
