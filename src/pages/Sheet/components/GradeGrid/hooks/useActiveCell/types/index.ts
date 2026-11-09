import type { TLesson } from '@/shared/types'
import type { TActiveCell, TPos, TSheetRow } from '../../../types'

export type TUseActiveCell = {
  rows: TSheetRow[]
  lessons: TLesson[]
  active: TPos
  onActive?: (cell: TActiveCell | undefined) => void
}
