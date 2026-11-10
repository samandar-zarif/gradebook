import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { coursesQueries } from '@/features/courses'
import { PERMISSIONS_KEY } from '@/features/permissions'

/**
 * When a re-read of the permissions (the matrix, or which courses the viewer is on) comes back
 * different, re-read the course list too: Whole school or a new course link changes which courses
 * the viewer sees. An unchanged re-read keeps the same data object (structural sharing), so the
 * routine re-reads on window focus cost nothing extra.
 */
export function useRefreshOnPermissionChange() {
  const qc = useQueryClient()
  useEffect(() => {
    const seen = new Map<string, unknown>()
    return qc.getQueryCache().subscribe((e) => {
      if (e.type !== 'updated' || e.action.type !== 'success' || e.query.queryKey[0] !== PERMISSIONS_KEY[0]) return
      const before = seen.get(e.query.queryHash)
      seen.set(e.query.queryHash, e.query.state.data)
      if (before !== undefined && before !== e.query.state.data) qc.invalidateQueries({ queryKey: coursesQueries.list().queryKey })
    })
  }, [qc])
}
