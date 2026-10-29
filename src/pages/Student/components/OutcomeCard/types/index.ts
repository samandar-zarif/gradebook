import type { TPeriod, TThresholdBand } from '@/shared/types'

export type TOutcomeCardProps = {
  band: TThresholdBand
  next?: TThresholdBand
  period: TPeriod
  score: number
  closed: boolean
}
