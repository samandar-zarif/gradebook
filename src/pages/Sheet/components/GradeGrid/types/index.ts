import type { Ref } from 'react'
import type { TGradeChange, TGradeMap, TLesson, TStudent, TThresholdBand } from '@/shared/types'

export type TCellMode = 'edit' | 'locked' | 'future'

export type TSheetRow = {
  student: TStudent
  total: number | null
  outcome?: TThresholdBand
}

export type TSelectionStats = { count: number; filled: number; sum: number; avg: number | null }

export type TGradeGridHandle = { pasteText: (text: string) => void }

export type TPresence = { name: string; studentId: string; lessonId: string }

export type TPos = { r: number; c: number }
export type TSel = { anchor: TPos; focus: TPos }
export type TRange = { r0: number; r1: number; c0: number; c1: number }
export type TEditing = TPos & { draft: string }
export type TPasted = TRange & { count: number; skipped: number }

/** The cell the selection's focus is on */
export type TActiveCell = { studentId: string; lessonId: string }

export type TBox = { top: number; left: number; width: number; height: number }

export type TGradeGridProps = {
  rows: TSheetRow[]
  lessons: TLesson[]
  grades: TGradeMap
  colWidth: number
  /** Without a student: the column's mode (header). With one: that cell's (own-scope edits lock other people's cells). */
  modeOf: (lesson: TLesson, studentId?: string) => TCellMode
  /** Lessons that have been taught; an empty cell there is a missing grade. */
  gradedLessons: Set<string>
  saving: Set<string>
  failed: Set<string>
  presence?: TPresence
  totalSub: string
  outcomeSub: string
  initialCol?: number
  onCommit: (changes: TGradeChange[]) => void
  onUndo: () => void
  onStats: (stats: TSelectionStats) => void
  onActive?: (cell: TActiveCell | undefined) => void
  ref?: Ref<TGradeGridHandle>
}
