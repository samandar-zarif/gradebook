import { useQuery } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import { APPLICATIONS_KEY } from '../../constants'

// One-page query: list_applications() is the platform admin's only (definer, checks is_platform_admin)
export function useApplications() {
  return useQuery({ queryKey: APPLICATIONS_KEY, queryFn: async () => unwrap(await supabase.rpc('list_applications')) })
}
