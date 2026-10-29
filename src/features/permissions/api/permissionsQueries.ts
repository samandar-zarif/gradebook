import { queryOptions } from '@tanstack/react-query'
import { mockApi } from '@/shared/api'

export const permissionsQueries = {
  matrix: () => queryOptions({ queryKey: ['permissions'], queryFn: mockApi.fetchPermissions }),
}
