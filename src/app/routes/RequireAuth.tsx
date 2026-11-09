import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/shared/auth'
import { PATHS } from '@/shared/constants'
import { AuthSplash } from './AuthSplash'

/** App screens: signed-out people go to Sign in; people without a school (applicants) to Start a school. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, me } = useAuth()
  if (session === null) return <Navigate to={PATHS.signIn} replace />
  if (!me) return <AuthSplash />
  if (!me.isAdmin && !me.member) return <Navigate to={PATHS.start} replace />
  return children
}
