import type { FieldErrors, UseFormReturn } from 'react-hook-form'
import type { TBandsForm } from '@/features/grading'
import type { TThresholdBand } from '@/shared/types'

export type TBandRowProps = {
  index: number
  band: TThresholdBand
  form: UseFormReturn<TBandsForm>
  error?: FieldErrors<TThresholdBand>
  issueMin: boolean
  issueMax: boolean
  count: number
  canEdit: boolean
  canRemove: boolean
  onRemove: () => void
}
