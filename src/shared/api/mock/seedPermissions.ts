import type { TAction, TPermissionMatrix, TScope, TTenantRole } from '@/shared/types'

/** Courses a TA is staffed on (course_staff). Jasur is on Cohort 7 only. */
export const TA_ASSIGNED_COURSES = ['c7']

export const TENANT_ROLES: TTenantRole[] = [
  { id: 'head', name: 'Head teacher', members: 1 },
  { id: 'ta', name: 'TA', members: 3 },
  { id: 'student', name: 'Student', members: 385 },
]

const row = (
  view_sheet: TScope, edit_grades: TScope, close_month: TScope, manage_students: TScope,
  manage_lessons: TScope, edit_thresholds: TScope, view_audit_log: TScope, manage_roles: TScope,
): Record<TAction, TScope> => ({
  view_sheet, edit_grades, close_month, manage_students, manage_lessons, edit_thresholds, view_audit_log, manage_roles,
})

// Default matrix: deliberately easy to change (CONTEXT: "seed a default that is easy to change").
export const DEFAULT_MATRIX: TPermissionMatrix = {
  head: row('tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant'),
  ta: row('assigned_courses', 'assigned_courses', 'none', 'none', 'assigned_courses', 'none', 'none', 'none'),
  student: row('own', 'none', 'none', 'none', 'none', 'none', 'none', 'none'),
}

// Ceiling set by the platform admin. NOTE: the design locks cells per role (e.g. Student ×
// edit_grades), so this mock keys the ceiling by role + action, unlike CONTEXT's
// `permission_ceilings(action, max_scope)`. Decide before Phase 6.
export const CEILINGS: TPermissionMatrix = {
  head: row('tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant'),
  ta: row('assigned_courses', 'assigned_courses', 'assigned_courses', 'assigned_courses', 'assigned_courses', 'assigned_courses', 'assigned_courses', 'none'),
  student: row('tenant', 'none', 'own', 'own', 'own', 'own', 'own', 'none'),
}
