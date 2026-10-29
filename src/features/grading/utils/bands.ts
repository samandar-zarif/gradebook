import type { TThresholdBand } from '@/shared/types'

export function bandFor(total: number | null, bands: TThresholdBand[]): TThresholdBand | undefined {
  if (total == null) return undefined
  const t = Math.round(total)
  return bands.find((b) => t >= b.min && t <= b.max)
}

export type TBandIssue =
  | { type: 'gap'; from: number; to: number }
  | { type: 'overlap'; from: number; to: number; a: number; b: number }

/**
 * Bands must cover 0–100 exactly once (integer scores).
 * Returns gaps and overlaps; indices in overlaps refer to the input array.
 */
export function findBandIssues(bands: TThresholdBand[]): TBandIssue[] {
  const issues: TBandIssue[] = []
  const sorted = bands
    .map((b, i) => ({ ...b, i }))
    .filter((b) => Number.isFinite(b.min) && Number.isFinite(b.max) && b.min <= b.max)
    .sort((a, b) => a.min - b.min || a.max - b.max)

  let covered = -1 // highest score covered so far
  let lastIdx = -1
  for (const b of sorted) {
    if (b.min > covered + 1) issues.push({ type: 'gap', from: covered + 1, to: b.min - 1 })
    else if (b.min <= covered) issues.push({ type: 'overlap', from: b.min, to: Math.min(covered, b.max), a: lastIdx, b: b.i })
    if (b.max > covered) {
      covered = b.max
      lastIdx = b.i
    }
  }
  if (covered < 100) issues.push({ type: 'gap', from: covered + 1, to: 100 })
  return issues
}

export const formatRange = (from: number, to: number) => (from === to ? `${from}` : `${from}–${to}`)
