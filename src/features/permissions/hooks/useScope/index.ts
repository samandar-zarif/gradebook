import { useAuth, useRole } from '@/shared/auth'
import type { TAction, TScope } from '@/shared/types'
import { usePermissions } from '../usePermissions'

/**
 * UI mirror of the viewer's scope for an action, from their own role's matrix row (a platform role
 * or the school's own): the head has tenant, the platform admin and a not-yet-loaded matrix count
 * as none. It only shapes the UI; the database is the real check.
 */
export function useScope(action: TAction): TScope {
  const { role } = useRole()
  const { me } = useAuth()
  const { data } = usePermissions(role.tenantId)
  if (role.key === 'head') return 'tenant'
  const roleId = me?.member?.roleId
  if (role.key === 'admin' || !data || roleId == null) return 'none'
  return data.matrix[roleId]?.[action] ?? 'none'
}
