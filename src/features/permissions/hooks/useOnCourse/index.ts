import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/shared/auth'
import { permissionsQueries } from '../../api'

/**
 * Whether the signed-in staff member is on the course now (an active course link), which their
 * assigned_courses and own scopes need there. Disabled without a course and for anyone not staff.
 */
export function useOnCourse(courseId: string | undefined) {
  const { me } = useAuth()
  const memberId = me?.member?.id
  return useQuery({
    ...permissionsQueries.onCourse(courseId ?? '', memberId ?? ''),
    enabled: !!courseId && !!memberId && me?.member?.roleKind === 'staff',
  })
}
