import type { TScope } from '@/shared/types'

/**
 * A staff member's scope on one course, as has_permission() decides it: assigned_courses and own
 * count only while they're on the course (onCourse undefined = not known yet, so none). Whole
 * school, none, and every student scope pass through unchanged.
 */
export function scopeOnCourse(scope: TScope, isStaff: boolean, onCourse: boolean | undefined): TScope {
  if (!isStaff || scope === 'tenant' || scope === 'none') return scope
  return onCourse ? scope : 'none'
}
