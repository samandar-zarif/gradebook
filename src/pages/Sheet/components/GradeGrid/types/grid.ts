import type { Ref } from 'react'
import type { GradeChange, GradeMap, Lesson, Student, ThresholdBand } from '@/shared/types'

export type CellMode = 'edit' | 'locked' | 'future'

export type SheetRow = {
  student: Student
  total: number | null
  outcome?: ThresholdBand
}

export type SelectionStats = { count: number; filled: number; sum: number; avg: number | null }

export type GradeGridHandle = { pasteText: (text: string) => void }

export type Presence = { name: string; studentId: string; lessonId: string }

export type Pos = { r: number; c: number }
export type Sel = { anchor: Pos; focus: Pos }
export type Range = { r0: number; r1: number; c0: number; c1: number }
export type Editing = Pos & { draft: string }
export type Pasted = Range & { count: number; skipped: number }

export type Box = { top: number; left: number; width: number; height: number }

export type GradeGridProps = {
  rows: SheetRow[]
  lessons: Lesson[]
  grades: GradeMap
  colWidth: number
  modeOf: (lesson: Lesson) => CellMode
  /** Lessons that have been taught; an empty cell there is a missing grade. */
  gradedLessons: Set<string>
  saving: Set<string>
  failed: Set<string>
  presence?: Presence
  totalSub: string
  outcomeSub: string
  initialCol?: number
  onCommit: (changes: GradeChange[]) => void
  onUndo: () => void
  onStats: (stats: SelectionStats) => void
  ref?: Ref<GradeGridHandle>
}
