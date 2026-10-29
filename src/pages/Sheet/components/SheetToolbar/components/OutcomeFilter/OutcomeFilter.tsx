import { CirclePlus } from 'lucide-react'
import { BAND_META, BAND_ORDER } from '@/features/grading'
import { cn } from '@/shared/lib/cn'
import type { TBandKind } from '@/shared/types'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'

type TProps = { outcomes: TBandKind[]; onChange: (update: (o: TBandKind[]) => TBandKind[]) => void }

export function OutcomeFilter({ outcomes, onChange }: TProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-dashed border-zinc-300 px-2.5 text-zinc-700 outline-none hover:bg-zinc-50',
          outcomes.length && 'border-solid border-brand-300 bg-brand-50 text-brand-700',
        )}
      >
        <CirclePlus className="size-[13px]" />
        Outcome
        {outcomes.length > 0 && <span className="rounded bg-white px-1 text-[11px]">{outcomes.length}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-44">
        {BAND_ORDER.map((k) => (
          <DropdownMenuCheckboxItem
            key={k}
            checked={outcomes.includes(k)}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(on) => onChange((o) => (on ? [...o, k] : o.filter((x) => x !== k)))}
          >
            <span className="size-2.5 rounded-[3px]" style={{ background: BAND_META[k].swatch }} />
            {BAND_META[k].name}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
