import { queryOptions } from '@tanstack/react-query'
import { mockApi } from '@/shared/api'

export const coursesQueries = {
  list: (assignedOnly?: string[]) =>
    queryOptions({
      queryKey: ['courses', assignedOnly?.join(',') ?? 'all'],
      queryFn: () => mockApi.fetchCourses(assignedOnly),
    }),
}
