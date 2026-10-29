import type { FieldArrayWithId, UseFieldArrayReturn, UseFormReturn } from 'react-hook-form'
import { Plus } from 'lucide-react'
import type { TBandIssue, TBandsForm } from '@/features/grading'
import { cn } from '@/shared/lib/cn'
import type { TThresholdBand } from '@/shared/types'
import { BandRow } from './components'
import { COLS } from './constants'

type TProps = {
  form: UseFormReturn<TBandsForm>
  fields: FieldArrayWithId<TBandsForm, 'bands'>[]
  bands: TThresholdBand[]
  issues: TBandIssue[]
  month: string
  canEdit: boolean
  countFor: (band: TThresholdBand) => number
  append: UseFieldArrayReturn<TBandsForm, 'bands'>['append']
  remove: UseFieldArrayReturn<TBandsForm, 'bands'>['remove']
}

export function BandsTable({ form, fields, bands, issues, month, canEdit, countFor, append, remove }: TProps) {
  const fieldErrors = form.formState.errors.bands
  return (
    <div className="mx-5 mt-4 overflow-x-auto rounded-lg border">
      <div className="min-w-[600px]">
        <div className={cn(COLS, 'h-8 items-center rounded-t-lg border-b bg-surface px-1.5 text-xs font-medium text-zinc-500')}>
          <span className="pl-1.5">Outcome type</span>
          <span className="pl-1.5">Min</span>
          <span className="pl-1.5">Max</span>
          <span className="pl-1.5">Label</span>
          <span className="pr-1.5 text-right">Students · {month}</span>
          <span />
        </div>
        {fields.map((field, i) => {
          const b = bands[i] ?? field
          return (
            <BandRow
              key={field.id}
              index={i}
              band={b}
              form={form}
              error={Array.isArray(fieldErrors) ? fieldErrors[i] : undefined}
              issueMin={issues.some((x) => (x.type === 'gap' && x.to + 1 === b.min) || (x.type === 'overlap' && x.b === i))}
              issueMax={issues.some((x) => (x.type === 'gap' && x.from - 1 === b.max) || (x.type === 'overlap' && x.a === i))}
              count={countFor(b)}
              canEdit={canEdit}
              canRemove={fields.length > 1}
              onRemove={() => remove(i)}
            />
          )
        })}
        {canEdit && (
          <button
            type="button"
            onClick={() => append({ kind: 'none', min: 0, max: 0, label: '' })}
            className="flex h-[34px] w-full items-center gap-1.5 px-3.5 text-zinc-500 hover:text-zinc-900"
          >
            <Plus className="size-[13px]" strokeWidth={2.2} />
            Add band
          </button>
        )}
      </div>
    </div>
  )
}
