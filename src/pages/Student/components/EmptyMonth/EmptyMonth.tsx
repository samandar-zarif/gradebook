import { CalendarMinus2 } from 'lucide-react'
import type { TPeriod } from '@/shared/types'

export function EmptyMonth({ period, fallback, onFallback }: { period: TPeriod; fallback?: TPeriod; onFallback: (id: string) => void }) {
  return (
    <div className="flex flex-col items-center gap-3.5 px-10 pt-20 pb-20 text-center">
      <div className="grid size-[120px] place-items-center rounded-full border-2 border-dashed border-zinc-300 bg-white">
        <CalendarMinus2 className="size-11 text-zinc-400" strokeWidth={1.5} />
      </div>
      <div className="text-[17px] font-semibold text-pretty">{period.label} grades aren't published yet</div>
      <div className="leading-normal text-pretty text-zinc-500">
        Scores appear here once your teacher publishes the first graded lesson of the month.
      </div>
      {fallback && fallback.id !== period.id && (
        <button onClick={() => onFallback(fallback.id)} className="mt-1.5 h-11 rounded-[10px] border bg-white px-4 font-medium hover:bg-zinc-50">
          See {fallback.label}
        </button>
      )}
    </div>
  )
}
