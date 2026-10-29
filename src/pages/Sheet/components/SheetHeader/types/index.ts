import type { TCourse, TSheetData } from '@/shared/types'

export type TSheetHeaderProps = {
  sheet: TSheetData
  courses: TCourse[]
  isOpen: boolean
  canClose: boolean
  onExport: () => void
  onCloseMonth: () => void
}
