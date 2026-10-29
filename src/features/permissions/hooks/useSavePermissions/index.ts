import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mockApi } from '@/shared/api'
import type { TPermissionMatrix } from '@/shared/types'
import { permissionsQueries } from '../../api'

export function useSavePermissions() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (matrix: TPermissionMatrix) => mockApi.savePermissions(matrix),
    onSuccess: () => qc.invalidateQueries({ queryKey: permissionsQueries.matrix().queryKey }),
  })
}
