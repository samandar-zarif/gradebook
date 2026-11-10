import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AppError } from '@/shared/api'
import { PERMISSIONS_KEY } from '../../api'

/**
 * When the database refuses anything (forbidden), the screen's permissions are out of date: the head
 * changed the matrix since they were read. Re-read them, so buttons and cells match the database
 * again without a reload. Mounted once, in the app shell; covers every query and mutation.
 */
export function useRecheckOnForbidden() {
  const qc = useQueryClient()
  useEffect(() => {
    const recheck = (error: unknown) => {
      if (error instanceof AppError && error.code === 'forbidden') qc.invalidateQueries({ queryKey: PERMISSIONS_KEY })
    }
    const offMutations = qc.getMutationCache().subscribe((e) => e.type === 'updated' && e.action.type === 'error' && recheck(e.action.error))
    const offQueries = qc.getQueryCache().subscribe((e) => e.type === 'updated' && e.action.type === 'error' && recheck(e.action.error))
    return () => {
      offMutations()
      offQueries()
    }
  }, [qc])
}
