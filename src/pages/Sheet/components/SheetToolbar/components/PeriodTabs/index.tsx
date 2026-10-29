import { Lock } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { TPeriod } from '@/shared/types'

export function PeriodTabs({ periods, period, onSelect }: { periods: TPeriod[]; period: TPeriod; onSelect: (p: TPeriod) => void }) {
  return (
    <div className="flex h-7 shrink-0 items-center rounded-[7px] bg-zinc-100 p-0.5">
      {periods
        .filter((p) => p.status !== 'not_started')
        .map((p) => {
          const selected = p.id === period.id
          return (
            <button
              key={p.id}
              onClick={() => onSelect(p)}
              className={cn(
                'flex h-6 items-center gap-1.5 rounded-[5px] px-2.5 text-zinc-500',
                selected && 'bg-white font-medium text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,.08)]',
              )}
            >
              {p.status === 'closed' ? <Lock className="size-3" strokeWidth={2.2} /> : <span className="size-1.5 rounded-full bg-green-600" />}
              {p.month}
              <span className={cn('font-normal', p.status === 'open' ? (selected ? 'text-green-700' : 'text-zinc-400') : selected ? 'text-zinc-500' : 'text-zinc-400')}>
                {p.status}
              </span>
            </button>
          )
        })}
    </div>
  )
}
