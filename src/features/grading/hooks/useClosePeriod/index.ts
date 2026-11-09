import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import { COURSES_KEY, gradingQueries } from '../../api'

export function useClosePeriod(courseId: string) {
  const qc = useQueryClient()
  return useMutation({
    // close_month: freezes the month, copies its bands and stores every active student's outcome
    mutationFn: async (periodId: string) => unwrap(await supabase.rpc('close_month', { p_course_id: courseId, p_month: periodId })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: gradingQueries.sheet(courseId).queryKey })
      qc.invalidateQueries({ queryKey: COURSES_KEY })
    },
  })
}
