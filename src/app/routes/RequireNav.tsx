import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useRole, type TNavKey } from '@/shared/auth'

/** Routes a role can't use redirect home (mirrors the nav; the DB enforces the real rule). */
export function RequireNav({ nav, children }: { nav: TNavKey; children: ReactNode }) {
  const { role } = useRole()
  return role.nav.includes(nav) ? children : <Navigate to={role.home} replace />
}
