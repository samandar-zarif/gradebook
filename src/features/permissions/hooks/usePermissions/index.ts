import { useQuery } from '@tanstack/react-query'
import { permissionsQueries } from '../../api'

export function usePermissions() {
  return useQuery(permissionsQueries.matrix())
}
