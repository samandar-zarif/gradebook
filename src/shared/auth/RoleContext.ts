import { createContext } from 'react'
import type { RoleKey } from '@/shared/types'
import type { RoleInfo } from './roles'

export type RoleContextValue = { role: RoleInfo; setRole: (r: RoleKey) => void }

export const RoleContext = createContext<RoleContextValue | null>(null)
