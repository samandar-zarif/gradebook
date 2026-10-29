import type { Lesson, Period, SheetData } from '@/shared/types'
import { gradeKey } from '@/shared/utils'

export function lessonsOf(sheet: SheetData, period: Period) {
  return sheet.lessons.filter((l) => l.periodId === period.id)
}

/** Lessons with at least one grade, i.e. already taught. Empty cells there are "missing". */
export function gradedLessonIds(sheet: SheetData, lessons: Lesson[]) {
  const out = new Set<string>()
  for (const l of lessons) if (sheet.students.some((s) => sheet.grades.get(gradeKey(s.id, l.id)) != null)) out.add(l.id)
  return out
}
