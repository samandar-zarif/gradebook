import type { TPeriod } from '@/shared/types'

export type TPeriodTabsProps = { periods: TPeriod[]; period: TPeriod; onSelect: (p: TPeriod) => void }
