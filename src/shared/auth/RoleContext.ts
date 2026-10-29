import { createContext } from 'react'
import type { TRoleKey } from '@/shared/types'
import type { TRoleInfo } from './roles'

export type TRoleContextValue = { role: TRoleInfo; setRole: (r: TRoleKey) => void }

export const RoleContext = createContext<TRoleContextValue | null>(null)
