import { useRole } from '@/shared/auth'
import type { Action } from '@/shared/types'
import { usePermissions } from './usePermissions'

/**
 * UI mirror of has_permission(): true when the viewer's role has any scope for the action.
 * Course reach is already narrowed by assignedCourses; the real check is RLS.
 */
export function useCan(action: Action) {
  const { role } = useRole()
  const { data } = usePermissions()
  if (role.key === 'admin') return true
  if (!data) return false
  return data.matrix[role.key][action] !== 'none'
}
