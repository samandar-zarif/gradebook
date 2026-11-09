import type { THistoryEntry } from '@/features/grading'

/** "Entered 85", "85 → 90", "Cleared 90" (null = no grade) */
export function describe(e: THistoryEntry) {
  if (e.from == null) return `Entered ${e.to}`
  if (e.to == null) return `Cleared ${e.from}`
  return `${e.from} → ${e.to}`
}

export const when = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
