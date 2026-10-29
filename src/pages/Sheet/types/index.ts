import type { usePeriodSummary } from '@/features/grading'

export type TPeriodSummary = NonNullable<ReturnType<typeof usePeriodSummary>>
export type TSummaryRow = TPeriodSummary['rows'][number]

export type TSheetLoaderProps = { courseId: string }
