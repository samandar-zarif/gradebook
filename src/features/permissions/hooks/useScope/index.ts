import { useAuth, useRole } from '@/shared/auth'
import type { TAction, TScope } from '@/shared/types'
import { scopeOnCourse } from '../../utils'
import { useOnCourse } from '../useOnCourse'
import { usePermissions } from '../usePermissions'

/**
 * UI mirror of the viewer's scope for an action, from their own role's matrix row (a platform role
 * or the school's own): the head has tenant, the platform admin and a not-yet-loaded matrix count
 * as none. Given a course, it's the scope on that course (scopeOnCourse). It only shapes the UI;
 * the database is the real check.
 */
export function useScope(action: TAction, courseId?: string): TScope {
  const { role } = useRole()
  const { me } = useAuth()
  const { data } = usePermissions(role.tenantId)
  const link = useOnCourse(courseId)
  const member = me?.member
  if (role.key === 'head') return 'tenant'
  if (role.key === 'admin' || !data || !member) return 'none'
  const scope = data.matrix[member.roleId]?.[action] ?? 'none'
  return courseId ? scopeOnCourse(scope, member.roleKind === 'staff', link.data) : scope
}
