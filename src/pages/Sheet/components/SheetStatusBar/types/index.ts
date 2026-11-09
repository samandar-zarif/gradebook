import type { ReactNode } from 'react'
import type { TSelectionStats } from '../../GradeGrid'

export type TSheetStatusBarProps = {
  isOpen: boolean
  savingCount: number
  failedCount: number
  shownRows: number
  totalRows: number
  stats: TSelectionStats
  /** The active cell's actions (history, correction) */
  actions?: ReactNode
}
