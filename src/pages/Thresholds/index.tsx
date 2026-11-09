import { useParams } from 'react-router-dom'
import { useBands, useSheet } from '@/features/grading'
import { ThresholdsView } from './components'

export default function Thresholds() {
  const { courseId = '' } = useParams()
  const sheet = useSheet(courseId)
  const bands = useBands(courseId)
  // RLS hides courses the viewer may not see: they come back as not found
  if (sheet.isError) return <div className="p-7 text-zinc-500">Couldn't load this course.</div>
  if (!sheet.data || !bands.data) return <div className="p-7 text-zinc-400">Loading…</div>
  return <ThresholdsView key={courseId} sheet={sheet.data} saved={bands.data} />
}
