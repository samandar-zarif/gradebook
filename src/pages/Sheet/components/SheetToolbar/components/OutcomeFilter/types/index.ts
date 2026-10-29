import type { TBandKind } from '@/shared/types'

export type TProps = { outcomes: TBandKind[]; onChange: (update: (o: TBandKind[]) => TBandKind[]) => void }
