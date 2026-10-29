import { useMemo } from 'react'
import type { TPeriod, TSheetData, TThresholdBand } from '@/shared/types'
import { gradeKey, weightedTotal } from '@/shared/utils'
import type { TOutcomeCounts } from '../../types'
import { bandFor, gradedLessonIds, lessonsOf } from '../../utils'

/** Per-student weighted totals and outcomes for one period, plus summary counts. */
export function usePeriodSummary(sheet: TSheetData | undefined, period: TPeriod | undefined, bands: TThresholdBand[] | undefined) {
  return useMemo(() => {
    if (!sheet || !period) return undefined
    const lessons = lessonsOf(sheet, period)
    const graded = gradedLessonIds(sheet, lessons)
    const counts: TOutcomeCounts = { gift: 0, none: 0, warning: 0, penalty: 0, uncovered: 0 }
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
