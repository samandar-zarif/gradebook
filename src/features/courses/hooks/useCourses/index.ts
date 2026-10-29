import { useQuery } from '@tanstack/react-query'
import { coursesQueries } from '../../api'

export function useCourses(assignedOnly?: string[]) {
  return useQuery(coursesQueries.list(assignedOnly))
}
