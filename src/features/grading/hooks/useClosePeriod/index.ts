import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mockApi } from '@/shared/api'
import { COURSES_KEY, gradingQueries } from '../../api'

export function useClosePeriod(courseId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (periodId: string) => mockApi.closePeriod(courseId, periodId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: gradingQueries.sheet(courseId).queryKey })
      qc.invalidateQueries({ queryKey: COURSES_KEY })
    },
  })
}
