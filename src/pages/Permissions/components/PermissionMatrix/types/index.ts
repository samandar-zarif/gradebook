import type { TPermissionMatrix, TTenantRole } from '@/shared/types'

export type TProps = { roles: TTenantRole[]; matrix: TPermissionMatrix; ceilings: TPermissionMatrix }
