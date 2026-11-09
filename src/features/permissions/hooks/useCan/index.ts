import { useRole } from '@/shared/auth'
import type { TAction } from '@/shared/types'
import { usePermissions } from '../usePermissions'

/**
 * UI mirror of has_permission(): true when the viewer's role has any scope for the action.
 * It only hides buttons; the database is the real check.
 */
export function useCan(action: TAction) {
  const { role } = useRole()
  const { data } = usePermissions(role.tenantId)
  if (role.key === 'head') return true
  if (role.key === 'admin' || !data) return false
  return data.matrix[role.key][action] !== 'none'
}
