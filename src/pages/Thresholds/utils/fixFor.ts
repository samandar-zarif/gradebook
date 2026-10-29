import { BAND_META, type TBandIssue } from '@/features/grading'
import type { TThresholdBand } from '@/shared/types'

export type TBandFix = { index: number; key: 'min' | 'max'; value: number; label: string }

/** One-click fix for the first problem: stretch the band below a gap, or trim the band before an overlap. */
export function fixFor(issue: TBandIssue | undefined, bands: TThresholdBand[]): TBandFix | undefined {
  if (!issue) return undefined
  if (issue.type === 'gap') {
    const below = bands.findIndex((b) => b.max === issue.from - 1)
    if (below !== -1) return { index: below, key: 'max' as const, value: issue.to, label: `Set ${BAND_META[bands[below].kind].name} max to ${issue.to}` }
    const above = bands.findIndex((b) => b.min === issue.to + 1)
    if (above !== -1) return { index: above, key: 'min' as const, value: issue.from, label: `Set ${BAND_META[bands[above].kind].name} min to ${issue.from}` }
    return undefined
  }
  const value = bands[issue.b].min - 1
  return { index: issue.a, key: 'max' as const, value, label: `Set ${BAND_META[bands[issue.a].kind].name} max to ${value}` }
}
