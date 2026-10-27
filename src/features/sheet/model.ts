import { useMemo } from 'react'
import { bandFor, gradeKey, weightedTotal } from '@/data/scoring'
import type { BandKind, Lesson, Period, SheetData, ThresholdBand } from '@/data/types'

export type OutcomeCounts = Record<BandKind | 'uncovered', number>

export function lessonsOf(sheet: SheetData, period: Period) {
  return sheet.lessons.filter((l) => l.periodId === period.id)
}

/** Lessons with at least one grade, i.e. already taught. Empty cells there are "missing". */
export function gradedLessonIds(sheet: SheetData, lessons: Lesson[]) {
  const out = new Set<string>()
  for (const l of lessons) if (sheet.students.some((s) => sheet.grades.get(gradeKey(s.id, l.id)) != null)) out.add(l.id)
  return out
}

/** Per-student weighted totals and outcomes for one period, plus summary counts. */
export function usePeriodSummary(sheet: SheetData | undefined, period: Period | undefined, bands: ThresholdBand[] | undefined) {
  return useMemo(() => {
    if (!sheet || !period) return undefined
    const lessons = lessonsOf(sheet, period)
    const graded = gradedLessonIds(sheet, lessons)
    const counts: OutcomeCounts = { gift: 0, none: 0, warning: 0, penalty: 0, uncovered: 0 }
    let missingStudents = 0
    const rows = sheet.students.map((student) => {
      const total = weightedTotal(student.id, lessons, sheet.grades)
      const outcome = bands ? bandFor(total, bands) : undefined
      const missing = lessons.some((l) => graded.has(l.id) && sheet.grades.get(gradeKey(student.id, l.id)) == null)
      if (missing) missingStudents++
      if (total != null) {
        if (outcome) counts[outcome.kind]++
        else counts.uncovered++
      }
      return { student, total, outcome, missing }
    })
    return { lessons, graded, rows, counts, missingStudents }
  }, [sheet, period, bands])
}
