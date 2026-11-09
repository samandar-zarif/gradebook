import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { queryClient, supabase } from '@/shared/api'
import { AuthContext } from './AuthContext'
import { meQuery } from './me'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const userRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    // Fires once with the stored session (INITIAL_SESSION), then on every sign-in, sign-out and refresh
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      // Another account must never see the previous one's cached data
      if (next?.user.id !== userRef.current) {
        queryClient.clear()
        userRef.current = next?.user.id
      }
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const user = session?.user
  const me = useQuery({ ...meQuery(user?.id ?? '', user?.email ?? ''), enabled: !!user })

  const value = useMemo(
    () => ({
      session,
      me: user ? me.data : undefined,
      meFailed: !!user && me.isError,
      signOut: async () => {
        await supabase.auth.signOut()
      },
    }),
    [session, user, me.data, me.isError],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
