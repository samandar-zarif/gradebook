import type { TGradeMap, TLesson } from '@/shared/types'
import type { TCellMode, TRange, TSheetRow } from '../../../types'

export type TGridRowProps = {
  top: number
  rowIndex: number
  row: TSheetRow
  lessons: TLesson[]
  vCols: number[]
  leftPad: number
  rightPad: number
  colWidth: number
  grades: TGradeMap
  modeOf: (l: TLesson, studentId?: string) => TCellMode
  gradedLessons: Set<string>
  saving: Set<string>
  failed: Set<string>
  activeRow: boolean
  range: TRange | null
  onCellDown: (r: number, c: number, shift: boolean) => void
  onCellEnter: (r: number, c: number) => void
  onCellDouble: (r: number, c: number) => void
}
