import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import type { TThresholdBand } from '@/shared/types'
import { gradingQueries } from '../../api'

export function useSaveBands(courseId: string) {
  const qc = useQueryClient()
  return useMutation({
    // replace_threshold_rules: the whole set, checked again in SQL (0-100 covered exactly once)
    mutationFn: async (bands: TThresholdBand[]) =>
      unwrap(await supabase.rpc('replace_threshold_rules', { p_course_id: courseId, p_bands: bands })),
    onSuccess: (_d, bands) => qc.setQueryData(gradingQueries.bands(courseId).queryKey, bands),
  })
}
