import type { BandKind, GradeMap, Lesson, ThresholdBand } from './types'

export const gradeKey = (studentId: string, lessonId: string) => `${studentId}:${lessonId}`

/** Weighted average of graded lessons, rounded to one decimal. null when nothing is graded. */
export function weightedTotal(studentId: string, lessons: Lesson[], grades: GradeMap): number | null {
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

export function bandFor(total: number | null, bands: ThresholdBand[]): ThresholdBand | undefined {
  if (total == null) return undefined
  const t = Math.round(total)
  return bands.find((b) => t >= b.min && t <= b.max)
}

export const BAND_META: Record<BandKind, { name: string; swatch: string; badge: string; bar: string; text: string; hist: string }> = {
  gift: { name: 'Gift', swatch: '#22c55e', badge: 'bg-[#ecfdf3] text-[#15803d] border-[#bbf7d0]', bar: '#dcfce7', text: '#15803d', hist: '#86efac' },
  none: { name: 'No outcome', swatch: '#d4d4d8', badge: 'bg-transparent text-[#a1a1aa] border-transparent', bar: '#f4f4f5', text: '#71717a', hist: '#d4d4d8' },
  warning: { name: 'Warning', swatch: '#f59e0b', badge: 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]', bar: '#fef3c7', text: '#b45309', hist: '#fcd34d' },
  penalty: { name: 'Penalty', swatch: '#ef4444', badge: 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]', bar: '#fee2e2', text: '#b91c1c', hist: '#fca5a5' },
}

export const BAND_ORDER: BandKind[] = ['gift', 'none', 'warning', 'penalty']

export type BandIssue =
  | { type: 'gap'; from: number; to: number }
  | { type: 'overlap'; from: number; to: number; a: number; b: number }

/**
 * Bands must cover 0–100 exactly once (integer scores).
 * Returns gaps and overlaps; indices in overlaps refer to the input array.
 */
export function findBandIssues(bands: ThresholdBand[]): BandIssue[] {
  const issues: BandIssue[] = []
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
