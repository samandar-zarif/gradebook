import { useBands, useSheet } from '@/features/grading'
import { DemoBar } from '@/shared/components'
import { StudentView } from './components'
import { COURSE_ID } from './constants'

export default function Student() {
  const sheet = useSheet(COURSE_ID)
  const bands = useBands(COURSE_ID)
  return (
    <div className="flex h-full flex-col bg-surface">
      <DemoBar />
      <div className="flex-1 overflow-auto">
        {sheet.data && bands.data ? <StudentView sheet={sheet.data} bands={bands.data} /> : <div className="p-8 text-center text-zinc-400">Loading…</div>}
      </div>
    </div>
  )
}
