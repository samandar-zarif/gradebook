import type { TAction, TActionScopes, TPermissionMatrix, TScope, TTenantRole } from '@/shared/types'

/** Courses a TA is staffed on (course_staff). Jasur is on Cohort 7 only. */
export const TA_ASSIGNED_COURSES = ['c7']

export const TENANT_ROLES: TTenantRole[] = [
  { id: 'head', name: 'Head teacher', members: 1 },
  { id: 'ta', name: 'TA', members: 3 },
  { id: 'student', name: 'Student', members: 385 },
]

// public.actions, in migration order
const ACTIONS: TAction[] = [
  'view_sheet', 'edit_grades', 'correct_closed_grades', 'invite_students', 'edit_students', 'remove_students',
  'edit_thresholds', 'close_month', 'manage_lessons', 'view_audit_log', 'manage_roles',
]

/** Every action at `scope`, except the ones listed in `except`. */
const row = (scope: TScope, except: Partial<Record<TAction, TScope>> = {}): Record<TAction, TScope> =>
  Object.fromEntries(ACTIONS.map((a) => [a, except[a] ?? scope])) as Record<TAction, TScope>

// action_scopes: `own` only for actions about a student's own records, manage_roles is all-or-nothing
export const ACTION_SCOPES: TActionScopes = Object.fromEntries(
  ACTIONS.map((a) => [
    a,
    a === 'manage_roles'
      ? ['none', 'tenant']
      : a === 'view_sheet' || a === 'view_audit_log'
        ? ['none', 'own', 'assigned_courses', 'tenant']
        : ['none', 'assigned_courses', 'tenant'],
  ]),
) as TActionScopes

// create_default_permissions. The head isn't stored in the matrix: has_permission always allows it.
export const DEFAULT_MATRIX: TPermissionMatrix = {
  head: row('tenant'),
  ta: row('none', { view_sheet: 'assigned_courses', edit_grades: 'assigned_courses', manage_lessons: 'assigned_courses' }),
  student: row('none', { view_sheet: 'own' }),
}

// permission_ceilings, keyed by role kind: staff up to their assigned courses (never the matrix
// itself), students their own sheet only
export const CEILINGS: TPermissionMatrix = {
  head: row('tenant'),
  ta: row('assigned_courses', { manage_roles: 'none' }),
  student: row('none', { view_sheet: 'own' }),
}
