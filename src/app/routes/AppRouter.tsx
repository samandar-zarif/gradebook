import { lazy, type ReactNode } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AppShell } from '@/app/layouts'
import type { TNavKey } from '@/shared/auth'
import { paths } from '@/shared/constants'
import { FirstCourse } from './FirstCourse'
import { PageSuspense } from './PageSuspense'
import { RedirectHome } from './RedirectHome'
import { RequireNav } from './RequireNav'
import { RequireStudent } from './RequireStudent'
import { RouteError } from './RouteError'

const Courses = lazy(() => import('@/pages/Courses'))
const Sheet = lazy(() => import('@/pages/Sheet'))
const Thresholds = lazy(() => import('@/pages/Thresholds'))
const Permissions = lazy(() => import('@/pages/Permissions'))
const Student = lazy(() => import('@/pages/Student'))
const Placeholder = lazy(() => import('@/pages/Placeholder'))

const guarded = (nav: TNavKey, page: ReactNode) => (
  <RequireNav nav={nav}>
    <PageSuspense>{page}</PageSuspense>
  </RequireNav>
)

const router = createBrowserRouter([
  {
    path: paths.me,
    errorElement: <RouteError />,
    element: (
      <RequireStudent>
        <PageSuspense>
          <Student />
        </PageSuspense>
      </RequireStudent>
    ),
  },
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <RedirectHome /> },
      { path: paths.courses, element: guarded('courses', <Courses />) },
      { path: paths.courseSheet, element: guarded('sheet', <Sheet />) },
      { path: paths.courseThresholds, element: guarded('thresholds', <Thresholds />) },
      { path: paths.sheet, element: guarded('sheet', <FirstCourse page="sheet" />) },
      { path: paths.thresholds, element: guarded('thresholds', <FirstCourse page="thresholds" />) },
      { path: paths.permissions, element: guarded('permissions', <Permissions />) },
      { path: paths.audit, element: guarded('audit', <Placeholder title="Audit log" phase="Phase 5 (grade history)" />) },
      { path: paths.members, element: guarded('members', <Placeholder title="Members" phase="Phase 3 (invites and TA assignment)" />) },
      { path: paths.billing, element: guarded('billing', <Placeholder title="Billing" phase="Phase 7 (Stripe)" />) },
      { path: paths.tenants, element: guarded('tenants', <Placeholder title="Tenants" phase="Phase 6 (ceiling editor)" />) },
      { path: paths.plans, element: guarded('plans', <Placeholder title="Plans" phase="Phase 7 (Stripe)" />) },
      { path: '*', element: <RedirectHome /> },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
