import type { TPermissionMatrix } from '@/shared/types'
import { sleep } from './db'
import { ACTION_SCOPES, CEILINGS, DEFAULT_MATRIX, TENANT_ROLES } from './seedPermissions'

let matrix: TPermissionMatrix = structuredClone(DEFAULT_MATRIX)

// select from roles, role_permissions, permission_ceilings, action_scopes
export async function fetchPermissions() {
  await sleep(200, 350)
  return { roles: TENANT_ROLES, matrix: structuredClone(matrix), ceilings: CEILINGS, actionScopes: ACTION_SCOPES }
}

// rpc('set_role_permissions', …) — the DB re-checks every scope against the ceiling
export async function savePermissions(next: TPermissionMatrix): Promise<void> {
  await sleep(450, 750)
  matrix = structuredClone(next)
}
