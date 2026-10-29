import { BAND_META, bandFor } from '@/features/grading'
import type { TThresholdBand } from '@/shared/types'

/** Current totals in 5-point bins, each coloured by the band its midpoint falls into. */
export function histogram(rows: { total: number | null }[], bands: TThresholdBand[]) {
  const bins = Array.from({ length: 20 }, () => 0)
  for (const r of rows) if (r.total != null) bins[Math.min(19, Math.floor(r.total / 5))]++
  return bins.map((count, i) => {
    const b = bandFor(i * 5 + 2, bands)
    return { count, color: b ? BAND_META[b.kind].hist : '#fecaca' }
  })
}

export const countInBand = (rows: { total: number | null }[], b: TThresholdBand) =>
  rows.filter((r) => r.total != null && Math.round(r.total) >= b.min && Math.round(r.total) <= b.max).length
