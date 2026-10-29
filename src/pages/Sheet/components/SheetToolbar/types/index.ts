import type { RefObject } from 'react'
import type { TBandKind, TPeriod } from '@/shared/types'

export type TSheetToolbarProps = {
  periods: TPeriod[]
  period: TPeriod
  onPeriod: (p: TPeriod) => void
  searchRef: RefObject<HTMLInputElement | null>
  search: string
  onSearch: (s: string) => void
  studentCount: number
  outcomes: TBandKind[]
  onOutcomes: (update: (o: TBandKind[]) => TBandKind[]) => void
  isOpen: boolean
  missingOnly: boolean
  missingCount: number
  onToggleMissing: () => void
  canEdit: boolean
  onPaste: (text: string) => void
}
