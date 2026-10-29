import { useQuery } from '@tanstack/react-query'
import { gradingQueries } from '../../api'

export function useBands(courseId: string | undefined) {
  return useQuery({ ...gradingQueries.bands(courseId ?? ''), enabled: !!courseId })
}
