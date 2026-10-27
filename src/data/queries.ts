import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'
import { gradeKey } from './scoring'
import { useRole } from '@/lib/role'
import type { Action, GradeChange, PermissionMatrix, SheetData, ThresholdBand } from './types'

export const keys = {
  courses: (scope: string) => ['courses', scope] as const,
  sheet: (courseId: string) => ['sheet', courseId] as const,
  bands: (courseId: string) => ['bands', courseId] as const,
  permissions: ['permissions'] as const,
}

export function useCourses(assignedOnly?: string[]) {
  return useQuery({
    queryKey: keys.courses(assignedOnly?.join(',') ?? 'all'),
    queryFn: () => api.fetchCourses(assignedOnly),
  })
}

export function useSheet(courseId: string | undefined) {
  return useQuery({
    queryKey: keys.sheet(courseId ?? ''),
    queryFn: () => api.fetchSheet(courseId!),
    enabled: !!courseId,
    staleTime: Infinity, // grid edits update the cache directly
  })
}

type Rollback = { key: string; prev: number | null; next: number | null }[]

/**
 * Bulk grade save with an optimistic update. On failure only the cells this
 * mutation wrote are restored, and only if nobody has overwritten them since.
 */
export function useSaveGrades(courseId: string) {
  const qc = useQueryClient()
  const key = keys.sheet(courseId)
  const patch = (fn: (grades: SheetData['grades']) => void) =>
    qc.setQueryData<SheetData>(key, (old) => {
      if (!old) return old
      const grades = new Map(old.grades)
      fn(grades)
      return { ...old, grades }
    })

  return useMutation({
    mutationKey: ['saveGrades', courseId],
    mutationFn: (changes: GradeChange[]) => api.saveGrades(courseId, changes),
    onMutate: async (changes): Promise<Rollback> => {
      await qc.cancelQueries({ queryKey: key })
      const current = qc.getQueryData<SheetData>(key)
      const rollback = changes.map((c) => {
        const k = gradeKey(c.studentId, c.lessonId)
        return { key: k, prev: current?.grades.get(k) ?? null, next: c.value }
      })
      patch((g) => changes.forEach((c) => g.set(gradeKey(c.studentId, c.lessonId), c.value)))
      return rollback
    },
    onError: (_err, _changes, rollback) => {
      if (!rollback) return
      patch((g) => rollback.forEach((r) => (g.get(r.key) ?? null) === r.next && g.set(r.key, r.prev)))
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['courses'] }),
  })
}

export function useClosePeriod(courseId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (periodId: string) => api.closePeriod(courseId, periodId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.sheet(courseId) })
      qc.invalidateQueries({ queryKey: ['courses'] })
    },
  })
}

export function useBands(courseId: string | undefined) {
  return useQuery({
    queryKey: keys.bands(courseId ?? ''),
    queryFn: () => api.fetchBands(courseId!),
    enabled: !!courseId,
  })
}

export function useSaveBands(courseId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (bands: ThresholdBand[]) => api.saveBands(courseId, bands),
    onSuccess: (_d, bands) => qc.setQueryData(keys.bands(courseId), bands),
  })
}

export function usePermissions() {
  return useQuery({ queryKey: keys.permissions, queryFn: api.fetchPermissions })
}

/**
 * UI mirror of has_permission(): true when the viewer's role has any scope for the action.
 * Course reach is already narrowed by assignedCourses; the real check is RLS.
 */
export function useCan(action: Action) {
  const { role } = useRole()
  const { data } = usePermissions()
  if (role.key === 'admin') return true
  if (!data) return false
  return data.matrix[role.key][action] !== 'none'
}

export function useSavePermissions() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (matrix: PermissionMatrix) => api.savePermissions(matrix),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.permissions }),
  })
}
