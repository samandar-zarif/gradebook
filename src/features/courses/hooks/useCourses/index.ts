import { useQuery } from '@tanstack/react-query'
import { coursesQueries } from '../../api'

/** The courses the viewer sees as staff. Pass enabled = false for the platform admin (no school). */
export function useCourses(enabled = true) {
  return useQuery({ ...coursesQueries.list(), enabled })
}
