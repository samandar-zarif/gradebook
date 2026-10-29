import type { TPeriod, TSheetData, TThresholdBand } from '@/shared/types'

export type TProps = {
  sheet: TSheetData
  bands: TThresholdBand[]
  period: TPeriod
  grade: (lessonId: string) => number | null
}
