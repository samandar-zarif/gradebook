import { useMemo, useState, type ReactNode } from 'react'
import type { TRoleKey } from '@/shared/types'
import { RoleContext } from './RoleContext'
import { ROLES } from './roles'

export function RoleProvider({ children }: { children: ReactNode }) {
  const [key, setKey] = useState<TRoleKey>('head')
  const value = useMemo(() => ({ role: ROLES[key], setRole: setKey }), [key])
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>
}
