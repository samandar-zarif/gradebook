import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import type { TAction, TScope, TTenantRole } from '@/shared/types'
import { permissionsQueries } from '../../api'
import type { TSaveArgs } from './types'

/** save_role_permissions: every cell of every role but the head, in one transaction; unchanged cells are skipped by the ceiling trigger. */
export function useSavePermissions(tenantId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ roles, matrix }: TSaveArgs) => {
      const cells = roles
        .filter((r: TTenantRole) => r.kind !== 'head')
        .flatMap((r) => (Object.entries(matrix[r.id]) as [TAction, TScope][]).map(([action, scope]) => ({ role_id: r.id, action, scope })))
      return unwrap(await supabase.rpc('save_role_permissions', { p_tenant_id: tenantId, p_cells: cells }))
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: permissionsQueries.matrix(tenantId).queryKey }),
  })
}
