import type { TPeriod } from '@/shared/types'

export type TProps = { periods: TPeriod[]; period: TPeriod; onSelect: (p: TPeriod) => void }
