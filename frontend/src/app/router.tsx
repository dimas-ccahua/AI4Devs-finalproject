import { createBrowserRouter, type RouteObject } from 'react-router'

import { DashboardLayout } from '@/app/layouts/dashboard-layout'
import { NotFoundPage } from '@/app/pages/not-found-page'
import { RouteErrorPage } from '@/app/pages/route-error-page'
import { FormationsPage } from '@/features/formations/formations-page'
import { NewFormationPage } from '@/features/formations/new-formation-page'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <DashboardLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <FormationsPage /> },
      { path: 'formations/new', element: <NewFormationPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
