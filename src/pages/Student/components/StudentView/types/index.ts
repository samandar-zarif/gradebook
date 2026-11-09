import type { TSheetData, TThresholdBand } from '@/shared/types'

export type TStudentViewProps = {
  sheet: TSheetData
  bands: TThresholdBand[]
  /** The student's school_members id: RLS returns only their own grades and outcomes */
  studentId: string
  courses: { id: string; name: string }[]
  onCourse: (courseId: string) => void
}
