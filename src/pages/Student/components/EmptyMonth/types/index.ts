import type { TPeriod } from '@/shared/types'

export type TEmptyMonthProps = { period: TPeriod; fallback?: TPeriod; onFallback: (id: string) => void }
