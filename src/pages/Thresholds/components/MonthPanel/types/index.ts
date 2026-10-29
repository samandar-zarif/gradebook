import type { ReactNode } from 'react'
import type { TOutcomeCounts } from '@/features/grading'
import type { TPeriod } from '@/shared/types'

export type TMonthPanelProps = {
  period: TPeriod
  gradedCount: number
  lessonCount: number
  studentCount: number
  missingStudents: number
  counts: TOutcomeCounts
  canClose: boolean
  onClose: () => void
}

export type TStatProps = { label: string; value: ReactNode }
