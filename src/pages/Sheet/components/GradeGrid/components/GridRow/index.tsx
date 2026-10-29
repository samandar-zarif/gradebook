import { memo } from 'react'
import { BAND_META } from '@/features/grading'
import { cn } from '@/shared/lib/cn'
import type { TGradeMap, TLesson } from '@/shared/types'
import { gradeKey } from '@/shared/utils'
import { NAME_W, OUTCOME_W, ROW_H, TOTAL_W } from '../../constants'
import type { TCellMode, TRange, TSheetRow } from '../../types'

type TRowProps = {
  top: number
  rowIndex: number
  row: TSheetRow
  lessons: TLesson[]
  vCols: number[]
  leftPad: number
  rightPad: number
  colWidth: number
  grades: TGradeMap
  modeOf: (l: TLesson) => TCellMode
  gradedLessons: Set<string>
  saving: Set<string>
  failed: Set<string>
  activeRow: boolean
  range: TRange | null
  onCellDown: (r: number, c: number, shift: boolean) => void
  onCellEnter: (r: number, c: number) => void
  onCellDouble: (r: number, c: number) => void
}

export const GridRow = memo(function GridRow({
  top,
  rowIndex,
  row,
  lessons,
  vCols,
  leftPad,
  rightPad,
  colWidth,
  grades,
  modeOf,
  gradedLessons,
  saving,
  failed,
  activeRow,
  range,
  onCellDown,
  onCellEnter,
  onCellDouble,
}: TRowProps) {
  const multi = range && (range.r0 !== range.r1 || range.c0 !== range.c1)
  const meta = row.outcome ? BAND_META[row.outcome.kind] : undefined
  return (
    <div className="absolute left-0 flex w-full" style={{ top, height: ROW_H }}>
      <div
        className="sticky left-0 z-10 flex shrink-0 items-center gap-2 border-b border-line-soft bg-white pr-2.5 shadow-[inset_-1px_0_0_#e4e4e7,4px_0_8px_-6px_rgba(0,0,0,.18)]"
        style={{ width: NAME_W }}
      >
        <span
          className={cn(
            'flex h-full w-[34px] items-center justify-end pr-1 font-mono text-[11px] text-zinc-400',
            activeRow && 'bg-[#eff6ff] text-[#1d4ed8]',
          )}
        >
          {rowIndex + 1}
        </span>
        <span className="grid size-5 shrink-0 place-items-center rounded-full border bg-zinc-100 text-[8.5px] font-semibold text-zinc-600">
          {row.student.initials}
        </span>
        <span className="truncate">{row.student.name}</span>
      </div>
      <div className="shrink-0" style={{ width: leftPad }} />
      {vCols.map((c) => {
        const l = lessons[c]
        const key = gradeKey(row.student.id, l.id)
        const v = grades.get(key) ?? null
        const mode = modeOf(l)
        const isFailed = failed.has(key)
        const isSaving = saving.has(key)
        const missing = v == null && mode === 'edit' && gradedLessons.has(l.id)
        return (
          <div
            key={l.id}
            role="gridcell"
            onMouseDown={(e) => (e.preventDefault(), onCellDown(rowIndex, c, e.shiftKey))}
            onMouseEnter={() => onCellEnter(rowIndex, c)}
            onDoubleClick={() => onCellDouble(rowIndex, c)}
            className={cn(
              'relative flex shrink-0 items-center justify-end border-r border-b border-line-soft px-2',
              mode === 'locked' && 'hatch text-zinc-500',
              mode === 'future' && 'cursor-not-allowed',
              multi && range && c >= range.c0 && c <= range.c1 && 'bg-[#eff6ff]',
              isFailed && 'bg-[#fef2f2] text-[#b91c1c] shadow-[inset_0_0_0_1px_#fca5a5]',
            )}
            style={{ width: colWidth }}
          >
            <span className={cn(isSaving && 'animate-pulse-soft text-zinc-600')}>{v ?? ''}</span>
            {missing && (
              <span className="absolute top-0 right-0 border-t-[8px] border-l-[8px] border-t-amber-500 border-l-transparent" title="Missing grade" />
            )}
          </div>
        )
      })}
      <div className="shrink-0 grow" style={{ width: rightPad }} />
      <div
        className="sticky z-10 flex shrink-0 items-center justify-end border-b border-line-soft bg-white px-2.5 font-semibold shadow-[inset_1px_0_0_#e4e4e7,-4px_0_8px_-6px_rgba(0,0,0,.18)]"
        style={{ width: TOTAL_W, right: OUTCOME_W }}
      >
        {row.total == null ? <span className="font-normal text-zinc-300">—</span> : row.total.toFixed(1)}
      </div>
      <div className="sticky right-0 z-10 flex shrink-0 items-center border-b border-l border-line-soft bg-white px-2.5" style={{ width: OUTCOME_W }}>
        {row.outcome && meta && (
          <span className={cn('flex h-5 items-center rounded-[5px] border px-[7px] text-[11.5px] font-medium', meta.badge)}>
            {row.outcome.kind === 'none' ? '—' : meta.name}
          </span>
        )}
      </div>
    </div>
  )
})
