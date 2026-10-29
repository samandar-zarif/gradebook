import { useQuery } from '@tanstack/react-query'
import { gradingQueries } from '../../api'

export function useSheet(courseId: string | undefined) {
  return useQuery({ ...gradingQueries.sheet(courseId ?? ''), enabled: !!courseId })
}
