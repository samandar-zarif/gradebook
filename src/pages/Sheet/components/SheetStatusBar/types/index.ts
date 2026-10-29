import type { TSelectionStats } from '../../GradeGrid'

export type TProps = {
  isOpen: boolean
  savingCount: number
  failedCount: number
  shownRows: number
  totalRows: number
  stats: TSelectionStats
}
