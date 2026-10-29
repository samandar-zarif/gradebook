import type { usePeriodSummary } from '@/features/grading'

export type PeriodSummary = NonNullable<ReturnType<typeof usePeriodSummary>>
export type SummaryRow = PeriodSummary['rows'][number]
