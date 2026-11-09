import { useQuery } from '@tanstack/react-query'
import { gradingQueries } from '../../api'

export function useGradeHistory(lessonId: string, memberId: string, enabled = true) {
  return useQuery({ ...gradingQueries.history(lessonId, memberId), enabled })
}
