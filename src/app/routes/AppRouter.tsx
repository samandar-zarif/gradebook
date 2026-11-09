import { lazy, type ReactNode } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AppShell } from '@/app/layouts'
import type { TNavKey } from '@/shared/auth'
import { PATHS } from '@/shared/constants'
import { FirstCourse } from './FirstCourse'
import { GuestOnly } from './GuestOnly'
import { PageSuspense } from './PageSuspense'
import { RedirectHome } from './RedirectHome'
import { RequireAuth } from './RequireAuth'
import { RequireNav } from './RequireNav'
import { RequireStudent } from './RequireStudent'
import { RouteError } from './RouteError'

const Courses = lazy(() => import('@/pages/Courses'))
const Sheet = lazy(() => import('@/pages/Sheet'))
const Thresholds = lazy(() => import('@/pages/Thresholds'))
const Permissions = lazy(() => import('@/pages/Permissions'))
const Student = lazy(() => import('@/pages/Student'))
const Placeholder = lazy(() => import('@/pages/Placeholder'))
const SignIn = lazy(() => import('@/pages/SignIn'))
const StartSchool = lazy(() => import('@/pages/StartSchool'))
const Applications = lazy(() => import('@/pages/Applications'))

const guarded = (nav: TNavKey, page: ReactNode) => (
  <RequireNav nav={nav}>
    <PageSuspense>{page}</PageSuspense>
  </RequireNav>
)

const router = createBrowserRouter([
  {
    path: PATHS.signIn,
    errorElement: <RouteError />,
    element: (
      <GuestOnly>
        <PageSuspense>
          <SignIn />
        </PageSuspense>
      </GuestOnly>
    ),
  },
  {
    // Signed out: sign up first. Signed in without a school: the application and its status.
    path: PATHS.start,
    errorElement: <RouteError />,
    element: (
      <PageSuspense>
        <StartSchool />
      </PageSuspense>
    ),
  },
  {
    path: PATHS.me,
    errorElement: <RouteError />,
    element: (
      <RequireAuth>
        <RequireStudent>
          <PageSuspense>
            <Student />
          </PageSuspense>
        </RequireStudent>
      </RequireAuth>
    ),
  },
  {
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    errorElement: <RouteError />,
    children: [
      { index: true, element: <RedirectHome /> },
      { path: PATHS.courses, element: guarded('courses', <Courses />) },
      { path: PATHS.courseSheet, element: guarded('sheet', <Sheet />) },
      { path: PATHS.courseThresholds, element: guarded('thresholds', <Thresholds />) },
      { path: PATHS.sheet, element: guarded('sheet', <FirstCourse page="sheet" />) },
      { path: PATHS.thresholds, element: guarded('thresholds', <FirstCourse page="thresholds" />) },
      { path: PATHS.permissions, element: guarded('permissions', <Permissions />) },
      { path: PATHS.audit, element: guarded('audit', <Placeholder title="Audit log" phase="Phase 5 (grade history)" />) },
      { path: PATHS.members, element: guarded('members', <Placeholder title="Members" phase="Phase 3 (invites and TA assignment)" />) },
      { path: PATHS.billing, element: guarded('billing', <Placeholder title="Billing" phase="Phase 7 (Stripe)" />) },
      { path: PATHS.applications, element: guarded('applications', <Applications />) },
      { path: '*', element: <RedirectHome /> },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
