import { Navigate } from 'react-router-dom'
import { useRole } from '@/shared/auth'

export function RedirectHome() {
  const { role } = useRole()
  return <Navigate to={role.home} replace />
}
