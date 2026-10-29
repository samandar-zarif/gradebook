import { cn } from '@/shared/lib/cn'
import { PRESENCE } from '../../constants'
import type { TSelectionStats } from '../GradeGrid'

type TProps = {
  isOpen: boolean
  savingCount: number
  failedCount: number
  shownRows: number
  totalRows: number
  stats: TSelectionStats
}

export function SheetStatusBar({ isOpen, savingCount, failedCount, shownRows, totalRows, stats }: TProps) {
  const status = savingCount
    ? { text: `Saving ${savingCount} cell${savingCount === 1 ? '' : 's'}…`, cls: 'text-zinc-500', dot: 'bg-zinc-400 animate-pulse' }
    : failedCount
      ? { text: `${failedCount} change${failedCount === 1 ? '' : 's'} not saved`, cls: 'text-red-700', dot: 'bg-red-600' }
      : { text: 'All changes saved', cls: 'text-green-700', dot: 'bg-green-600' }

  return (
    <div className="flex h-7 shrink-0 items-center gap-2 border-t bg-surface px-3.5 text-[11.5px] text-zinc-500">
      {isOpen ? (
        <>
          <span className="text-[#1d4ed8]">{PRESENCE.length} editors online</span>
          <span className="text-zinc-300">·</span>
          <span className={cn('flex items-center gap-[5px]', status.cls)}>
            <span className={cn('size-1.5 rounded-full', status.dot)} />
            {status.text}
          </span>
        </>
      ) : (
        <span>Read-only</span>
      )}
      <div className="flex-1" />
      <span>
        {[
          shownRows !== totalRows && `${shownRows} of ${totalRows} students`,
          stats.count > 1 && `Selection: ${stats.count} cells${stats.avg != null ? ` · avg ${stats.avg.toFixed(1)} · sum ${stats.sum}` : ''}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </span>
    </div>
  )
}
