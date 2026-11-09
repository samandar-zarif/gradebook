import { bandFor, lessonsOf } from '@/features/grading'
import type { TPeriod, TSheetData, TThresholdBand } from '@/shared/types'
import { weightedTotal } from '@/shared/utils'

/** The month's total and band. A closed month shows what close_month stored (its own bands, corrections included). */
export function monthResult(sheet: TSheetData, bands: TThresholdBand[], period: TPeriod, studentId: string) {
  const stored = period.status === 'closed' ? sheet.outcomes.get(period.id)?.get(studentId) : undefined
  const total = (stored ? stored.total : weightedTotal(studentId, lessonsOf(sheet, period), sheet.grades)) ?? 0
  return { score: Math.round(total), band: stored ? stored.band : bandFor(total, bands) }
}
