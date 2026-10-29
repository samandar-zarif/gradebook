import type { FieldArrayWithId, UseFieldArrayReturn, UseFormReturn } from 'react-hook-form'
import type { TBandIssue, TBandsForm } from '@/features/grading'
import type { TThresholdBand } from '@/shared/types'

export type TBandsTableProps = {
  form: UseFormReturn<TBandsForm>
  fields: FieldArrayWithId<TBandsForm, 'bands'>[]
  bands: TThresholdBand[]
  issues: TBandIssue[]
  month: string
  canEdit: boolean
  countFor: (band: TThresholdBand) => number
  append: UseFieldArrayReturn<TBandsForm, 'bands'>['append']
  remove: UseFieldArrayReturn<TBandsForm, 'bands'>['remove']
}
