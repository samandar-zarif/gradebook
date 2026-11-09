import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import { COURSES_KEY, gradingQueries } from '../../api'
import type { TCorrection } from './types'

/** correct_grade: a closed month's grade, with a required reason; the outcome is recalculated. */
export function useCorrectGrade(courseId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (c: TCorrection) =>
      unwrap(
        await supabase.rpc('correct_grade', {
          p_lesson_id: c.lessonId,
          p_member_id: c.studentId,
          p_score: c.score as number, // null clears the cell; the generated type doesn't know
          p_reason: c.reason,
        }),
      ),
    onSuccess: (_d, c) => {
      qc.invalidateQueries({ queryKey: gradingQueries.sheet(courseId).queryKey })
      qc.invalidateQueries({ queryKey: gradingQueries.history(c.lessonId, c.studentId).queryKey })
      qc.invalidateQueries({ queryKey: COURSES_KEY })
    },
  })
}
