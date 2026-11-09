import { useMemo } from 'react'
import { roleInfo } from './roles'
import { useAuth } from './useAuth'

/** The signed-in admin's or member's role. Only for screens behind RequireAuth's app routes. */
export function useRole() {
  const { me } = useAuth()
  const role = useMemo(() => (me ? roleInfo(me) : undefined), [me])
  if (!role) throw new Error('useRole needs a signed-in admin or school member')
  return { role }
}
