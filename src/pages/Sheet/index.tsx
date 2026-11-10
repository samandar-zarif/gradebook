import { useParams } from 'react-router-dom'
import { useBands, useSheet } from '@/features/grading'
import { NoAccess, SheetSkeleton, SheetView } from './components'
import { useSheetAccess } from './hooks'
import type { TSheetLoaderProps } from './types'

export default function Sheet() {
  const { courseId = '' } = useParams()
  const access = useSheetAccess(courseId)
  if (access === 'loading') return <SheetSkeleton />
  if (access === 'none') return <NoAccess />
  return <SheetLoader key={courseId} courseId={courseId} />
}

function SheetLoader({ courseId }: TSheetLoaderProps) {
  const sheet = useSheet(courseId)
  const bands = useBands(courseId)
  if (sheet.isError) return <div className="p-8 text-zinc-500">Couldn't load this course.</div>
  if (!sheet.data || !bands.data) return <SheetSkeleton />
  return <SheetView sheet={sheet.data} bands={bands.data} />
}
