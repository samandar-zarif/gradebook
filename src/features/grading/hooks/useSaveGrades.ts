import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mockApi } from '@/shared/api'
import type { GradeChange, SheetData } from '@/shared/types'
import { gradeKey } from '@/shared/utils'
import { COURSES_KEY, gradingQueries } from '../api'

type Rollback = { key: string; prev: number | null; next: number | null }[]

export const saveGradesKey = (courseId: string) => ['saveGrades', courseId] as const

/**
 * Bulk grade save with an optimistic update. On failure only the cells this
 * mutation wrote are restored, and only if nobody has overwritten them since.
 * Silent: the sheet shows its own rollback card with Retry.
 */
export function useSaveGrades(courseId: string) {
  const qc = useQueryClient()
  const { queryKey } = gradingQueries.sheet(courseId)
  const patch = (fn: (grades: SheetData['grades']) => void) =>
    qc.setQueryData(queryKey, (old) => {
      if (!old) return old
      const grades = new Map(old.grades)
      fn(grades)
      return { ...old, grades }
    })

  return useMutation({
    mutationKey: saveGradesKey(courseId),
    mutationFn: (changes: GradeChange[]) => mockApi.saveGrades(courseId, changes),
    meta: { silent: true },
    onMutate: async (changes): Promise<Rollback> => {
      await qc.cancelQueries({ queryKey })
      const current = qc.getQueryData(queryKey)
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
    onSuccess: () => qc.invalidateQueries({ queryKey: COURSES_KEY }),
  })
}
