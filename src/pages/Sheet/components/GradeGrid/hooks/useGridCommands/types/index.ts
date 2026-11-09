import type { Dispatch, SetStateAction } from 'react'
import type { TGradeChange, TGradeMap, TLesson } from '@/shared/types'
import type { TCellMode, TPasted, TRange, TSel, TSheetRow } from '../../../types'

export type TGridCommandsArgs = {
  rows: TSheetRow[]
  lessons: TLesson[]
  grades: TGradeMap
  modeOf: (lesson: TLesson, studentId?: string) => TCellMode
  range: TRange
  maxR: number
  maxC: number
  onCommit: (changes: TGradeChange[]) => void
  setSel: Dispatch<SetStateAction<TSel>>
  setPasted: Dispatch<SetStateAction<TPasted | null>>
}
