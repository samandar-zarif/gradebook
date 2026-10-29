import { Navigate, useParams } from 'react-router-dom'
import { useBands, useSheet } from '@/features/grading'
import { canAccessCourse, useRole } from '@/shared/auth'
import { PATHS } from '@/shared/constants'
import { SheetSkeleton, SheetView } from './components'
import type { TSheetLoaderProps } from './types'

export default function Sheet() {
  const { courseId = '' } = useParams()
  const { role } = useRole()
  if (!canAccessCourse(role, courseId)) return <Navigate to={PATHS.courses} replace />
  return <SheetLoader key={courseId} courseId={courseId} />
}

function SheetLoader({ courseId }: TSheetLoaderProps) {
  const sheet = useSheet(courseId)
  const bands = useBands(courseId)
  if (sheet.isError) return <div className="p-8 text-zinc-500">Couldn't load this course.</div>
  if (!sheet.data || !bands.data) return <SheetSkeleton />
  return <SheetView sheet={sheet.data} bands={bands.data} />
}
