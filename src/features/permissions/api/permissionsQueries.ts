import { queryOptions } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import type { TAction, TActionScopes, TPermissionMatrix, TScope, TTenantRole } from '@/shared/types'
import { ROLE_IDS } from '../constants'

const ROLE_BY_ID: Record<number, TTenantRole['id']> = { 1: 'head', [ROLE_IDS.ta]: 'ta', [ROLE_IDS.student]: 'student' }

// roles, role_permissions (this school), permission_ceilings (by role kind) and action_scopes
async function fetchPermissions(tenantId: string) {
  const [cells, ceilingRows, pairs, members] = await Promise.all([
    supabase.from('role_permissions').select('role_id, action, scope').eq('tenant_id', tenantId),
    supabase.from('permission_ceilings').select('role_kind, action, max_scope'),
    supabase.from('action_scopes').select('action, scope, role_kinds'),
    // member counts: the head reads everyone; other roles only use the matrix for useCan
    supabase.from('school_members').select('role_id').eq('tenant_id', tenantId).is('removed_at', null),
  ])
  const actions = [...new Set(unwrap(pairs).map((p) => p.action as TAction))]
  const full = () => Object.fromEntries(actions.map((a) => [a, 'tenant'])) as Record<TAction, TScope>
  const matrix: TPermissionMatrix = { head: full(), ta: full(), student: full() }
  const ceilings: TPermissionMatrix = { head: full(), ta: full(), student: full() }
  for (const c of unwrap(cells)) {
    const role = ROLE_BY_ID[c.role_id]
    if (role) matrix[role][c.action as TAction] = c.scope as TScope
  }
  for (const c of unwrap(ceilingRows)) ceilings[c.role_kind === 'staff' ? 'ta' : 'student'][c.action as TAction] = c.max_scope as TScope

  // Each role is offered only the scopes that mean something for its kind; the head's column is fixed
  const actionScopes: TActionScopes = { head: {} as TActionScopes['head'], ta: {} as TActionScopes['ta'], student: {} as TActionScopes['student'] }
  for (const p of unwrap(pairs)) {
    const action = p.action as TAction
    const scope = p.scope as TScope
    ;(actionScopes.head[action] ??= []).push(scope)
    if (p.role_kinds.includes('staff')) (actionScopes.ta[action] ??= []).push(scope)
    if (p.role_kinds.includes('student')) (actionScopes.student[action] ??= []).push(scope)
  }

  const count = (id: number) => unwrap(members).filter((m) => m.role_id === id).length
  const roles: TTenantRole[] = [
    { id: 'head', name: 'Head teacher', members: count(1) },
    { id: 'ta', name: 'TA', members: count(ROLE_IDS.ta) },
    { id: 'student', name: 'Student', members: count(ROLE_IDS.student) },
  ]
  return { roles, matrix, ceilings, actionScopes }
}

export const permissionsQueries = {
  matrix: (tenantId: string) =>
    queryOptions({
      queryKey: ['permissions', tenantId],
      queryFn: () => fetchPermissions(tenantId),
      // The head may change the matrix while others have the app open: pick it up on return to the
      // window (the database is the real check either way)
      refetchOnWindowFocus: true,
    }),
}
