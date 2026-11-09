import type { TPeriod, TSheetData, TThresholdBand } from '@/shared/types'

export type TPeriodViewProps = {
  sheet: TSheetData
  bands: TThresholdBand[]
  period: TPeriod
  studentId: string
  grade: (lessonId: string) => number | null
}
