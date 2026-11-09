import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { TMe } from './me'

export type TAuthValue = {
  /** undefined while the stored session is being read */
  session: Session | null | undefined
  /** undefined while loading, or when signed out */
  me: TMe | undefined
  /** Signed in, but who they are couldn't be loaded (network, or a database without the schema) */
  meFailed: boolean
  signOut: () => Promise<void>
}

export const AuthContext = createContext<TAuthValue | null>(null)
