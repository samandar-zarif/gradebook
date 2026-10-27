import type { ReactNode } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { CoursesPage } from '@/features/courses/CoursesPage'
import { PermissionsPage } from '@/features/permissions/PermissionsPage'
import { Placeholder } from '@/features/Placeholder'
import { SheetPage } from '@/features/sheet/SheetPage'
import { StudentPage } from '@/features/student/StudentPage'
import { ThresholdsPage } from '@/features/thresholds/ThresholdsPage'
import { useCourses } from '@/data/queries'
import { useRole, type NavKey } from '@/lib/role'

/** Routes a role can't use redirect home (mirrors the nav; the DB enforces the real rule). */
function Allow({ nav, children }: { nav: NavKey; children: ReactNode }) {
  const { role } = useRole()
  return role.nav.includes(nav) ? children : <Navigate to={role.home} replace />
}

function Home() {
  const { role } = useRole()
  return <Navigate to={role.home} replace />
}

/** /sheet and /thresholds without a course: open the first course the role can see. */
function FirstCourse({ page }: { page: 'sheet' | 'thresholds' }) {
  const { role } = useRole()
  const { data } = useCourses(role.assignedCourses)
  if (!data) return null
  return <Navigate to={data[0] ? `/courses/${data[0].id}/${page}` : '/courses'} replace />
}

function StudentOnly() {
  const { role } = useRole()
  return role.key === 'student' ? <StudentPage /> : <Navigate to={role.home} replace />
}

const router = createBrowserRouter([
  { path: '/me', element: <StudentOnly /> },
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Home /> },
      { path: 'courses', element: <Allow nav="courses"><CoursesPage /></Allow> },
      { path: 'courses/:courseId/sheet', element: <Allow nav="sheet"><SheetPage /></Allow> },
      { path: 'courses/:courseId/thresholds', element: <Allow nav="thresholds"><ThresholdsPage /></Allow> },
      { path: 'sheet', element: <Allow nav="sheet"><FirstCourse page="sheet" /></Allow> },
      { path: 'thresholds', element: <Allow nav="thresholds"><FirstCourse page="thresholds" /></Allow> },
      { path: 'permissions', element: <Allow nav="permissions"><PermissionsPage /></Allow> },
      { path: 'audit', element: <Allow nav="audit"><Placeholder title="Audit log" phase="Phase 5 (grade history)" /></Allow> },
      { path: 'members', element: <Allow nav="members"><Placeholder title="Members" phase="Phase 3 (invites and TA assignment)" /></Allow> },
      { path: 'billing', element: <Allow nav="billing"><Placeholder title="Billing" phase="Phase 7 (Stripe)" /></Allow> },
      { path: 'admin/tenants', element: <Allow nav="tenants"><Placeholder title="Tenants" phase="Phase 6 (ceiling editor)" /></Allow> },
      { path: 'admin/plans', element: <Allow nav="plans"><Placeholder title="Plans" phase="Phase 7 (Stripe)" /></Allow> },
      { path: '*', element: <Home /> },
    ],
  },
])

export function App() {
  return <RouterProvider router={router} />
}
