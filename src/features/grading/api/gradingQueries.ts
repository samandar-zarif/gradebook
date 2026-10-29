import { queryOptions } from '@tanstack/react-query'
import { mockApi } from '@/shared/api'

export const gradingQueries = {
  sheet: (courseId: string) =>
    queryOptions({
      queryKey: ['sheet', courseId],
      queryFn: () => mockApi.fetchSheet(courseId),
      staleTime: Infinity, // grid edits update the cache directly
    }),
  bands: (courseId: string) =>
    queryOptions({
      queryKey: ['bands', courseId],
      queryFn: () => mockApi.fetchBands(courseId),
    }),
}

/** Course list key root (owned by features/courses); grade changes move its averages. */
export const COURSES_KEY = ['courses'] as const
