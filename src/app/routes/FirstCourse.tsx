import { Navigate } from 'react-router-dom'
import { useCourses } from '@/features/courses'
import { useRole } from '@/shared/auth'
import { courseSheetPath, courseThresholdsPath, PATHS } from '@/shared/constants'

const TO = { sheet: courseSheetPath, thresholds: courseThresholdsPath }

/** /sheet and /thresholds without a course: open the first course the role can see. */
export function FirstCourse({ page }: { page: 'sheet' | 'thresholds' }) {
  const { role } = useRole()
  const { data } = useCourses(role.assignedCourses)
  if (!data) return null
  return <Navigate to={data[0] ? TO[page](data[0].id) : PATHS.courses} replace />
}
