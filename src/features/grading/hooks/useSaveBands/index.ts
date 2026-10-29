import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mockApi } from '@/shared/api'
import type { TThresholdBand } from '@/shared/types'
import { gradingQueries } from '../../api'

export function useSaveBands(courseId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (bands: TThresholdBand[]) => mockApi.saveBands(courseId, bands),
    onSuccess: (_d, bands) => qc.setQueryData(gradingQueries.bands(courseId).queryKey, bands),
  })
}
