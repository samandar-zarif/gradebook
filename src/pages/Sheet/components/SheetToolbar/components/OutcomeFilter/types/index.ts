import type { TBandKind } from '@/shared/types'

export type TOutcomeFilterProps = { outcomes: TBandKind[]; onChange: (update: (o: TBandKind[]) => TBandKind[]) => void }
