import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import { coursesQueries } from '../../api'
import type { TCreateCourse } from './types'

/** create_course: the course, its weekday lessons and default bands. Resolves to the new id. Silent: the form shows its errors. */
export function useCreateCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (c: TCreateCourse) =>
      unwrap(
        await supabase.rpc('create_course', {
          p_tenant_id: c.tenantId,
          p_name: c.name,
          p_starts_on: c.startsOn,
          p_ends_on: c.endsOn,
          p_weekdays: c.weekdays,
        }),
      ),
    meta: { silent: true },
    onSuccess: () => qc.invalidateQueries({ queryKey: coursesQueries.list().queryKey }),
  })
}
