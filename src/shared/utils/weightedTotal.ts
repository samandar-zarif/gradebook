import type { TGradeMap, TLesson } from '@/shared/types'
import { gradeKey } from './gradeKey'

/** Weighted average of graded lessons, rounded to one decimal. null when nothing is graded. */
export function weightedTotal(studentId: string, lessons: TLesson[], grades: TGradeMap): number | null {
  let sum = 0
  let weights = 0
  for (const l of lessons) {
    const v = grades.get(gradeKey(studentId, l.id))
    if (v == null) continue
    sum += v * l.weight
    weights += l.weight
  }
  return weights === 0 ? null : Math.round((sum / weights) * 10) / 10
}
