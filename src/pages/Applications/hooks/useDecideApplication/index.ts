import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import { APPLICATIONS_KEY } from '../../constants'
import type { TDecision } from './types'

/** approve_application creates the school and its head; reject_application stores the reason. */
export function useDecideApplication() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (d: TDecision) => {
      if (d.approve) unwrap(await supabase.rpc('approve_application', { p_application_id: d.id }))
      else unwrap(await supabase.rpc('reject_application', { p_application_id: d.id, p_reason: d.reason }))
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: APPLICATIONS_KEY }),
  })
}
