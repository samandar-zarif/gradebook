import { useScope } from '@/features/permissions'
import { useAuth } from '@/shared/auth'
import { isOwnCell } from '../../../../utils'
import type { TCanCorrectArgs } from './types'

/** correct_closed_grades for this cell: own scope corrects only the scores this person entered (the database checks the same). */
export function useCanCorrect({ sheet, cell }: TCanCorrectArgs) {
  const { me } = useAuth()
  const scope = useScope('correct_closed_grades', sheet.course.id)
  if (scope === 'none') return false
  return scope !== 'own' || isOwnCell(sheet, me?.userId, cell.studentId, cell.lessonId)
}
