import type { TActionScopes, TPermissionMatrix, TTenantRole } from '@/shared/types'

export type TPermissionMatrixProps = {
  roles: TTenantRole[]
  matrix: TPermissionMatrix
  ceilings: TPermissionMatrix
  actionScopes: TActionScopes
}
