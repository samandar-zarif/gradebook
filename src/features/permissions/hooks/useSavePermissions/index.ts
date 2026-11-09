import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import type { TAction, TPermissionMatrix, TScope } from '@/shared/types'
import { permissionsQueries } from '../../api'
import { ROLE_IDS } from '../../constants'

/** save_role_permissions: every TA and Student cell in one transaction; unchanged cells are skipped by the ceiling trigger. */
export function useSavePermissions(tenantId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (matrix: TPermissionMatrix) => {
      const cells = (['ta', 'student'] as const).flatMap((role) =>
        (Object.entries(matrix[role]) as [TAction, TScope][]).map(([action, scope]) => ({ role_id: ROLE_IDS[role], action, scope })),
      )
      return unwrap(await supabase.rpc('save_role_permissions', { p_tenant_id: tenantId, p_cells: cells }))
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: permissionsQueries.matrix(tenantId).queryKey }),
  })
}
