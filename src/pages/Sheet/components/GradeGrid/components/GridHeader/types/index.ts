import type { VirtualItem } from '@tanstack/react-virtual'
import type { TLesson } from '@/shared/types'
import type { TCellMode } from '../../../types'

export type TGridHeaderProps = {
  lessons: TLesson[]
  vColItems: VirtualItem[]
  leftPad: number
  rightPad: number
  colWidth: number
  modeOf: (lesson: TLesson) => TCellMode
  activeCol: number
  totalSub: string
  outcomeSub: string
}
