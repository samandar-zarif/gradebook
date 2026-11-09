import type { TSheetData } from '@/shared/types'
import { gradeKey } from '@/shared/utils'

/**
 * Own scope's cell rule, mirroring grade_author() in the database: a cell is yours when it's empty
 * or you saved its current score. A cell typed but not yet refetched has no author yet: yours.
 */
export function isOwnCell(sheet: TSheetData, userId: string | undefined, studentId: string, lessonId: string) {
  const key = gradeKey(studentId, lessonId)
  return !sheet.authors.has(key) || (!!userId && sheet.authors.get(key) === userId)
}
