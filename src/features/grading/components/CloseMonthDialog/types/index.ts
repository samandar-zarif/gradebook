import type { TCourse, TPeriod } from '@/shared/types'
import type { TOutcomeCounts } from '../../../types'

export type TCloseMonthDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  course: TCourse
  period: TPeriod
  counts: TOutcomeCounts
  missingStudents: number
  pending: boolean
  onConfirm: () => void
  onOpenSheet?: () => void
}
