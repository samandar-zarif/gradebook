import { queryOptions } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import type { TAction, TActionScopes, TPermissionMatrix, TScope, TTenantRole } from '@/shared/types'

type TKind = TTenantRole['kind']

// Columns: the head, then staff roles, then student roles; platform roles before the school's own
const KIND_ORDER: Record<TKind, number> = { head: 0, staff: 1, student: 2 }

/** Every action at one scope: the head's fixed row, and the starting point of each map */
const filled = <T,>(actions: TAction[], value: () => T) => Object.fromEntries(actions.map((a) => [a, value()])) as Record<TAction, T>

// roles (the platform's and this school's), role_permissions, permission_ceilings and action_scopes
async function fetchPermissions(tenantId: string) {
  const [roleRows, cells, ceilingRows, pairs, members] = await Promise.all([
    supabase.from('roles').select('id, kind, name').or(`tenant_id.is.null,tenant_id.eq.${tenantId}`),
    supabase.from('role_permissions').select('role_id, action, scope').eq('tenant_id', tenantId),
    supabase.from('permission_ceilings').select('role_kind, action, max_scope'),
    supabase.from('action_scopes').select('action, scope, role_kinds'),
    // member counts: the head reads everyone; other roles only use the matrix for useScope
    supabase.from('school_members').select('role_id').eq('tenant_id', tenantId).is('removed_at', null),
  ])
  const actions = [...new Set(unwrap(pairs).map((p) => p.action as TAction))]
  const roles: TTenantRole[] = unwrap(roleRows)
    .map((r) => ({ id: r.id, kind: r.kind as TKind, name: r.name, members: unwrap(members).filter((m) => m.role_id === r.id).length }))
    .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.id - b.id)

  // The head's row is fixed (has_permission always allows the head); the others come from the matrix
  const matrix: TPermissionMatrix = Object.fromEntries(roles.map((r) => [r.id, filled<TScope>(actions, () => (r.kind === 'head' ? 'tenant' : 'none'))]))
  for (const c of unwrap(cells)) if (matrix[c.role_id]) matrix[c.role_id][c.action as TAction] = c.scope as TScope

  // Ceilings and choosable scopes are per role kind; each role gets its kind's
  const kindCeiling: Record<TKind, Record<TAction, TScope>> = { head: filled(actions, () => 'tenant'), staff: filled(actions, () => 'none'), student: filled(actions, () => 'none') }
  for (const c of unwrap(ceilingRows)) kindCeiling[c.role_kind as TKind][c.action as TAction] = c.max_scope as TScope
  const kindScopes: Record<TKind, Record<TAction, TScope[]>> = { head: filled(actions, () => []), staff: filled(actions, () => []), student: filled(actions, () => []) }
  for (const p of unwrap(pairs)) {
    kindScopes.head[p.action as TAction].push(p.scope as TScope)
    for (const kind of p.role_kinds) kindScopes[kind as TKind]?.[p.action as TAction].push(p.scope as TScope)
  }

  const ceilings: TPermissionMatrix = Object.fromEntries(roles.map((r) => [r.id, kindCeiling[r.kind]]))
  const actionScopes: TActionScopes = Object.fromEntries(roles.map((r) => [r.id, kindScopes[r.kind]]))
  return { roles, matrix, ceilings, actionScopes }
}

/** Every school's matrix: invalidate this to re-read the viewer's permissions */
export const PERMISSIONS_KEY = ['permissions'] as const

export const permissionsQueries = {
  matrix: (tenantId: string) =>
    queryOptions({
      queryKey: [...PERMISSIONS_KEY, tenantId],
      queryFn: () => fetchPermissions(tenantId),
      // The head may change the matrix while others have the app open: pick it up on return to the
      // window (the database is the real check either way)
      refetchOnWindowFocus: true,
    }),
  /** Whether this member is on the course now (an active course link): what assigned_courses, and staff's own, require */
  onCourse: (courseId: string, memberId: string) =>
    queryOptions({
      // Under PERMISSIONS_KEY, so a refusal or a return to the window re-reads it with the matrix
      queryKey: [...PERMISSIONS_KEY, 'onCourse', courseId, memberId],
      queryFn: async () =>
        unwrap(
          await supabase.from('course_members').select('member_id').eq('course_id', courseId).eq('member_id', memberId).is('removed_at', null),
        ).length > 0,
      refetchOnWindowFocus: true,
    }),
}
