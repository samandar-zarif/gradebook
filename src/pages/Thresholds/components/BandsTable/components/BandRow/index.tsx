import { ChevronDown, Ellipsis } from 'lucide-react'
import { BAND_META, BAND_ORDER } from '@/features/grading'
import { cn } from '@/shared/lib/cn'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { COLS } from '../../constants'
import { INPUT_CLASS, INVALID_CLASS } from './constants'
import type { TBandRowProps } from './types'

export function BandRow({ index: i, band: b, form, error: err, issueMin, issueMax, count, canEdit, canRemove, onRemove }: TBandRowProps) {
  return (
    <div className={cn(COLS, 'h-9 items-center border-b border-line-soft px-1.5')}>
      <div className="px-1">
        <label className="relative flex h-[26px] items-center gap-2 rounded-[5px] border px-2 focus-within:ring-2 focus-within:ring-brand-200">
          <span className="size-2.5 rounded-[3px]" style={{ background: BAND_META[b.kind].swatch }} />
          <select disabled={!canEdit} {...form.register(`bands.${i}.kind`)} className="flex-1 appearance-none bg-transparent outline-none">
            {BAND_ORDER.map((k) => (
              <option key={k} value={k}>
                {BAND_META[k].name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none size-[11px] text-zinc-400" strokeWidth={2.4} />
        </label>
      </div>
      <div className="px-1">
        <input
          type="number"
          disabled={!canEdit}
          title={err?.min?.message}
          {...form.register(`bands.${i}.min`, { valueAsNumber: true })}
          className={cn(INPUT_CLASS, 'text-right', (issueMin || err?.min) && INVALID_CLASS)}
        />
      </div>
      <div className="px-1">
        <input
          type="number"
          disabled={!canEdit}
          title={err?.max?.message}
          {...form.register(`bands.${i}.max`, { valueAsNumber: true })}
          className={cn(INPUT_CLASS, 'text-right', (issueMax || err?.max) && INVALID_CLASS)}
        />
      </div>
      <div className="px-1">
        <input
          disabled={!canEdit}
          placeholder="—"
          {...form.register(`bands.${i}.label`)}
          className={cn(INPUT_CLASS, 'placeholder:text-zinc-400', err?.label && INVALID_CLASS)}
        />
      </div>
      <span className="pr-1.5 text-right">{count}</span>
      {canEdit ? (
        <DropdownMenu>
          <DropdownMenuTrigger className="grid h-6 place-items-center rounded text-zinc-400 outline-none hover:bg-zinc-100">
            <Ellipsis className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem variant="destructive" disabled={!canRemove} onSelect={onRemove}>
              Remove band
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span />
      )}
    </div>
  )
}
