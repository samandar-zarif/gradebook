import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/shared/auth'
import { PATHS } from '@/shared/constants'
import { AuthSplash } from './AuthSplash'

/** Sign in: once signed in, go home (RequireAuth then picks the right screen). */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  if (session === undefined) return <AuthSplash />
  return session ? <Navigate to={PATHS.home} replace /> : children
}
