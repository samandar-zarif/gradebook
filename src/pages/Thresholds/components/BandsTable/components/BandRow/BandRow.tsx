import type { FieldErrors, UseFormReturn } from 'react-hook-form'
import { ChevronDown, Ellipsis } from 'lucide-react'
import { BAND_META, BAND_ORDER, type TBandsForm } from '@/features/grading'
import { cn } from '@/shared/lib/cn'
import type { TThresholdBand } from '@/shared/types'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { COLS } from '../../constants'

const input =
  'h-[26px] w-full rounded-[5px] border px-2 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200 disabled:bg-transparent disabled:text-zinc-500'
const bad = 'border-red-600 text-red-700 shadow-[0_0_0_3px_rgba(220,38,38,.15)]'

type TProps = {
  index: number
  band: TThresholdBand
  form: UseFormReturn<TBandsForm>
  error?: FieldErrors<TThresholdBand>
  issueMin: boolean
  issueMax: boolean
  count: number
  canEdit: boolean
  canRemove: boolean
  onRemove: () => void
}

export function BandRow({ index: i, band: b, form, error: err, issueMin, issueMax, count, canEdit, canRemove, onRemove }: TProps) {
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
          className={cn(input, 'text-right', (issueMin || err?.min) && bad)}
        />
      </div>
      <div className="px-1">
        <input
          type="number"
          disabled={!canEdit}
          title={err?.max?.message}
          {...form.register(`bands.${i}.max`, { valueAsNumber: true })}
          className={cn(input, 'text-right', (issueMax || err?.max) && bad)}
        />
      </div>
      <div className="px-1">
        <input
          disabled={!canEdit}
          placeholder="—"
          {...form.register(`bands.${i}.label`)}
          className={cn(input, 'placeholder:text-zinc-400', err?.label && bad)}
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
