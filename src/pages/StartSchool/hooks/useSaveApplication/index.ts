import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import { useAuth } from '@/shared/auth'
import type { TSaveApplication } from './types'

/** Submits the application. Editing a rejected one sends it back to pending (resubmit trigger). */
export function useSaveApplication() {
  const qc = useQueryClient()
  const { me } = useAuth()
  return useMutation({
    mutationFn: async ({ id, schoolName, website, size, courses, notes }: TSaveApplication) => {
      const row = { school_name: schoolName, website, size, courses, notes: notes || null }
      if (id) unwrap(await supabase.from('school_applications').update(row).eq('id', id).select('id').single())
      else unwrap(await supabase.from('school_applications').insert(row).select('id').single())
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me', me?.userId] }),
  })
}
