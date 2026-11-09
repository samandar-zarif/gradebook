import type { TTenantRole } from '@/shared/types'

/** The system roles' ids (roles table). The head isn't in the matrix: has_permission always allows it. */
export const ROLE_IDS: Record<Exclude<TTenantRole['id'], 'head'>, number> = { ta: 2, student: 3 }
