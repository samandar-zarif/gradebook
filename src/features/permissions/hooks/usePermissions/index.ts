import { useQuery } from '@tanstack/react-query'
import { permissionsQueries } from '../../api'

/** The school's matrix; disabled for the platform admin (no school). */
export function usePermissions(tenantId: string | undefined) {
  return useQuery({ ...permissionsQueries.matrix(tenantId ?? ''), enabled: !!tenantId })
}
