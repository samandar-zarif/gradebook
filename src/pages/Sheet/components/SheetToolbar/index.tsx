import type { RefObject } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { TBandKind, TPeriod } from '@/shared/types'
import { OutcomeFilter, PasteButton, PeriodTabs } from './components'

type TProps = {
  periods: TPeriod[]
  period: TPeriod
  onPeriod: (p: TPeriod) => void
  searchRef: RefObject<HTMLInputElement | null>
  search: string
  onSearch: (s: string) => void
  studentCount: number
  outcomes: TBandKind[]
  onOutcomes: (update: (o: TBandKind[]) => TBandKind[]) => void
  isOpen: boolean
  missingOnly: boolean
  missingCount: number
  onToggleMissing: () => void
  canEdit: boolean
  onPaste: (text: string) => void
}

export function SheetToolbar({
  periods,
  period,
  onPeriod,
  searchRef,
  search,
  onSearch,
  studentCount,
  outcomes,
  onOutcomes,
  isOpen,
  missingOnly,
  missingCount,
  onToggleMissing,
  canEdit,
  onPaste,
}: TProps) {
  return (
    <div className="relative z-20 flex h-11 shrink-0 items-center gap-2 overflow-x-auto border-b pr-4 pl-5">
      <PeriodTabs periods={periods} period={period} onSelect={onPeriod} />
      <label className="ml-1.5 flex h-7 w-[248px] shrink-0 items-center gap-2 rounded-md border px-[9px] text-zinc-400 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-200">
        <Search className="size-[13px]" />
        <input
          ref={searchRef}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && (onSearch(''), e.currentTarget.blur())}
          placeholder={`Search ${studentCount} students`}
          className="min-w-0 flex-1 bg-transparent text-zinc-900 outline-none placeholder:text-zinc-400"
        />
        <span className="kbd border-zinc-200">/</span>
      </label>
      <OutcomeFilter outcomes={outcomes} onChange={onOutcomes} />
      {isOpen && (
        <button
          onClick={onToggleMissing}
          className={cn(
            'flex h-7 shrink-0 items-center gap-1.5 rounded-md border bg-surface px-2.5 text-zinc-700 hover:bg-zinc-100',
            missingOnly && 'border-amber-300 bg-amber-50 text-amber-900',
          )}
        >
          Missing grades
          <span className={cn('rounded bg-zinc-200 px-[5px] text-[11px]', missingOnly && 'bg-amber-200')}>{missingCount}</span>
        </button>
      )}
      <div className="flex-1" />
      {canEdit && <PasteButton onPaste={onPaste} />}
    </div>
  )
}
