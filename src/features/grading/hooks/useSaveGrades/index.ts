import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import type { TGradeChange, TSheetData } from '@/shared/types'
import { gradeKey } from '@/shared/utils'
import { COURSES_KEY, gradingQueries } from '../../api'
import type { TRollback } from './types'

export const saveGradesKey = (courseId: string) => ['saveGrades', courseId] as const

/**
 * Bulk grade save with an optimistic update. On failure only the cells this
 * mutation wrote are restored, and only if nobody has overwritten them since.
 * Silent: the sheet shows its own rollback card with Retry.
 */
export function useSaveGrades(courseId: string) {
  const qc = useQueryClient()
  const { queryKey } = gradingQueries.sheet(courseId)
  const patch = (fn: (grades: TSheetData['grades']) => void) =>
    qc.setQueryData(queryKey, (old) => {
      if (!old) return old
      const grades = new Map(old.grades)
      fn(grades)
      return { ...old, grades }
    })

  return useMutation({
    mutationKey: saveGradesKey(courseId),
    // save_grades: one round trip and one transaction for any number of cells; null clears a cell
    mutationFn: async (changes: TGradeChange[]) =>
      unwrap(
        await supabase.rpc('save_grades', {
          p_course_id: courseId,
          p_cells: changes.map((c) => ({ lesson_id: c.lessonId, member_id: c.studentId, score: c.value })),
        }),
      ),
    meta: { silent: true },
    onMutate: async (changes): Promise<TRollback> => {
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
