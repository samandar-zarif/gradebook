import type { BandKind } from '@/shared/types'

export type OutcomeCounts = Record<BandKind | 'uncovered', number>
