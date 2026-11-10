import type { TBandKind } from '@/shared/types'

export type TOutcomeCounts = Record<TBandKind | 'uncovered', number>

/** One change of one cell: from → to (null = no grade), by whom, and the reason for a correction. */
export type THistoryEntry = {
  id: number
  from: number | null
  to: number | null
  by: string
  /** The editor's current role name ("Head teacher", "TA", a school's own role); null when not visible */
  role: string | null
  at: string
  reason: string | null
}
