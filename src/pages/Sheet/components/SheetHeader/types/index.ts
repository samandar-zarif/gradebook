import type { TCourse, TSheetData } from '@/shared/types'

export type TProps = {
  sheet: TSheetData
  courses: TCourse[]
  isOpen: boolean
  canClose: boolean
  onExport: () => void
  onCloseMonth: () => void
}
