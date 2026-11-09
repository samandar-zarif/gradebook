import { useRole } from '@/shared/auth'
import type { TAction, TScope } from '@/shared/types'
import { usePermissions } from '../usePermissions'

/**
 * UI mirror of the viewer's scope for an action: the head has tenant, the platform admin and a
 * not-yet-loaded matrix count as none. It only shapes the UI; the database is the real check.
 */
export function useScope(action: TAction): TScope {
  const { role } = useRole()
  const { data } = usePermissions(role.tenantId)
  if (role.key === 'head') return 'tenant'
  if (role.key === 'admin' || !data) return 'none'
  return data.matrix[role.key][action]
}
