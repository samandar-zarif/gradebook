import type { TActiveCell } from '../../../../GradeGrid'

export type TCorrectGradeDialogProps = TActiveCell & {
  courseId: string
  /** "L7 · Ali Karimov · October" */
  title: string
  current: number | null
  open: boolean
  onOpenChange: (open: boolean) => void
}
