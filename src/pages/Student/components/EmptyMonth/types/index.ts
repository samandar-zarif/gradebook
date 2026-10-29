import type { TPeriod } from '@/shared/types'

export type TProps = { period: TPeriod; fallback?: TPeriod; onFallback: (id: string) => void }
