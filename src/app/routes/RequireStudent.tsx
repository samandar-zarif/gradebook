import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useRole } from '@/shared/auth'

export function RequireStudent({ children }: { children: ReactNode }) {
  const { role } = useRole()
  return role.key === 'student' ? children : <Navigate to={role.home} replace />
}
