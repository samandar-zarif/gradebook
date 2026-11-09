import { useMemo } from 'react'
import type { TPeriod, TSheetData, TThresholdBand } from '@/shared/types'
import { gradeKey, weightedTotal } from '@/shared/utils'
import type { TOutcomeCounts } from '../../types'
import { bandFor, gradedLessonIds, lessonsOf } from '../../utils'

/**
 * Per-student weighted totals and outcomes for one period, plus summary counts.
 * A closed month shows what close_month stored (its own bands, corrections included), never a
 * recomputation with today's bands.
 */
export function usePeriodSummary(sheet: TSheetData | undefined, period: TPeriod | undefined, bands: TThresholdBand[] | undefined) {
  return useMemo(() => {
    if (!sheet || !period) return undefined
    const lessons = lessonsOf(sheet, period)
    const graded = gradedLessonIds(sheet, lessons)
    const stored = period.status === 'closed' ? sheet.outcomes.get(period.id) : undefined
    const counts: TOutcomeCounts = { gift: 0, none: 0, warning: 0, penalty: 0, uncovered: 0 }
    let missingStudents = 0
    const rows = sheet.students.map((student) => {
      const kept = stored?.get(student.id)
      const total = stored ? (kept?.total ?? null) : weightedTotal(student.id, lessons, sheet.grades)
      const outcome = stored ? kept?.band : bands ? bandFor(total, bands) : undefined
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
