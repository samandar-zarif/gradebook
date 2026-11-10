import { useGradeHistory } from '@/features/grading'
import type { THistoryListProps } from './types'
import { describe, when } from './utils'

/** One cell's history, newest first: every change, who made it, and the reason for a correction. */
export function HistoryList({ lessonId, studentId }: THistoryListProps) {
  const { data, isPending } = useGradeHistory(lessonId, studentId)
  if (isPending) return <div className="p-3 text-zinc-400">Loading…</div>
  if (!data?.length) return <div className="p-3 text-zinc-500">No changes yet: this cell was never graded.</div>
  return (
    <ol className="flex max-h-72 flex-col overflow-auto py-1">
      {data.map((e) => (
        <li key={e.id} className="flex flex-col gap-0.5 border-b border-line-soft px-3 py-2 last:border-b-0">
          <div className="flex items-baseline gap-2">
            <span className="font-medium tabular-nums">{describe(e)}</span>
            {e.reason && <span className="rounded border border-[#fde68a] bg-[#fffbeb] px-1 text-[10.5px] text-[#b45309]">Correction</span>}
            <span className="ml-auto text-[11.5px] text-zinc-400">{when(e.at)}</span>
          </div>
          <div className="text-[11.5px] text-zinc-500">
            {e.by}
            {e.role && <span className="text-zinc-400"> · {e.role}</span>}
          </div>
          {e.reason && <div className="text-[12px] text-pretty text-zinc-700">“{e.reason}”</div>}
        </li>
      ))}
    </ol>
  )
}
