import type { TBandIssue } from '@/features/grading'
import type { TBandFix } from '../../../utils'

export type TBandIssueAlertProps = {
  issues: TBandIssue[]
  rows: { total: number | null }[]
  fix?: TBandFix
  canEdit: boolean
  onFix: (fix: TBandFix) => void
}
