import { Navigate, useParams } from 'react-router-dom'
import { useBands, useSheet } from '@/features/grading'
import { canAccessCourse, useRole } from '@/shared/auth'
import { PATHS } from '@/shared/constants'
import { ThresholdsView } from './components'

export default function Thresholds() {
  const { courseId = '' } = useParams()
  const { role } = useRole()
  const sheet = useSheet(courseId)
  const bands = useBands(courseId)
  if (!canAccessCourse(role, courseId)) return <Navigate to={PATHS.courses} replace />
  if (!sheet.data || !bands.data) return <div className="p-7 text-zinc-400">Loading…</div>
  return <ThresholdsView key={courseId} sheet={sheet.data} saved={bands.data} />
}
