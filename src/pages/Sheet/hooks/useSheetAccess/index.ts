import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { gradingQueries } from '@/features/grading'
import { useOnCourse, usePermissions, useScope } from '@/features/permissions'
import { useRole } from '@/shared/auth'
import type { TSheetAccess } from './types'

/**
 * Whether the viewer may see this course's sheet (view_sheet on this course), from the matrix and
 * course link the app keeps fresh. Without access the cached sheet is dropped, so when access comes
 * back the grades load fresh from the database instead of showing what was on screen before.
 */
export function useSheetAccess(courseId: string): TSheetAccess {
  const { role } = useRole()
  const { data } = usePermissions(role.tenantId)
  const scope = useScope('view_sheet', courseId)
  const link = useOnCourse(courseId)
  const qc = useQueryClient()
  const access: TSheetAccess =
    role.key === 'head' ? 'ok' : !data || (scope === 'none' && link.isLoading) ? 'loading' : scope === 'none' ? 'none' : 'ok'
  useEffect(() => {
    if (access === 'none') qc.removeQueries({ queryKey: gradingQueries.sheet(courseId).queryKey })
  }, [access, courseId, qc])
  return access
}
