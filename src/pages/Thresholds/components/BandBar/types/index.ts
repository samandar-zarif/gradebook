import type { TBandIssue } from '@/features/grading'
import type { TThresholdBand } from '@/shared/types'
import type { TEdge } from '../utils'

export type TBandBarProps = {
  bands: TThresholdBand[]
  issues: TBandIssue[]
  histogram: { count: number; color: string }[]
  readOnly: boolean
  onMoveEdge: (edge: TEdge, at: number) => void
}
