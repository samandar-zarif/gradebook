import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type Ref,
} from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { BAND_META, gradeKey } from '@/data/scoring'
import type { GradeChange, GradeMap, Lesson, Student, ThresholdBand } from '@/data/types'
import { cn } from '@/lib/utils'
import { parseScore, parseTsv, toTsv } from './tsv'

// Fixed geometry: fixed widths keep overlay math trivial (x = NAME_W + col * colWidth).
const NAME_W = 228
const TOTAL_W = 84
const OUTCOME_W = 96
const ROW_H = 32
const HEAD_H = 44

export type CellMode = 'edit' | 'locked' | 'future'

export type SheetRow = {
  student: Student
  total: number | null
  outcome?: ThresholdBand
}

export type SelectionStats = { count: number; filled: number; sum: number; avg: number | null }

export type GradeGridHandle = { pasteText: (text: string) => void }

type Pos = { r: number; c: number }
type Sel = { anchor: Pos; focus: Pos }
type Range = { r0: number; r1: number; c0: number; c1: number }

const rangeOf = ({ anchor: a, focus: f }: Sel): Range => ({
  r0: Math.min(a.r, f.r),
  r1: Math.max(a.r, f.r),
  c0: Math.min(a.c, f.c),
  c1: Math.max(a.c, f.c),
})

type Props = {
  rows: SheetRow[]
  lessons: Lesson[]
  grades: GradeMap
  colWidth: number
  modeOf: (lesson: Lesson) => CellMode
  /** Lessons that have been taught; an empty cell there is a missing grade. */
  gradedLessons: Set<string>
  saving: Set<string>
  failed: Set<string>
  presence?: { name: string; studentId: string; lessonId: string }
  totalSub: string
  outcomeSub: string
  initialCol?: number
  onCommit: (changes: GradeChange[]) => void
  onUndo: () => void
  onStats: (stats: SelectionStats) => void
  ref?: Ref<GradeGridHandle>
}

export function GradeGrid({
  rows,
  lessons,
  grades,
  colWidth,
  modeOf,
  gradedLessons,
  saving,
  failed,
  presence,
  totalSub,
  outcomeSub,
  initialCol = 0,
  onCommit,
  onUndo,
  onStats,
  ref,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [sel, setSel] = useState<Sel>({ anchor: { r: 0, c: initialCol }, focus: { r: 0, c: initialCol } })
  const [editing, setEditing] = useState<{ r: number; c: number; draft: string } | null>(null)
  const [pasted, setPasted] = useState<(Range & { count: number; skipped: number }) | null>(null)
  const dragging = useRef(false)

  const rowV = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_H,
    paddingStart: HEAD_H,
    scrollPaddingStart: HEAD_H,
    overscan: 10,
  })
  const colV = useVirtualizer({
    horizontal: true,
    count: lessons.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => colWidth,
    paddingStart: NAME_W,
    paddingEnd: TOTAL_W + OUTCOME_W,
    scrollPaddingStart: NAME_W,
    scrollPaddingEnd: TOTAL_W + OUTCOME_W,
    overscan: 4,
  })

  // Open the sheet scrolled to the current period (a few closed lessons stay visible for context).
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = Math.max(0, (initialCol - 4) * colWidth)
  }, [initialCol, colWidth])

  // Keep the selection inside the grid when filters shrink it.
  const maxR = rows.length - 1
  const maxC = lessons.length - 1
  const clampPos = useCallback(
    (p: Pos): Pos => ({ r: Math.max(0, Math.min(maxR, p.r)), c: Math.max(0, Math.min(maxC, p.c)) }),
    [maxR, maxC],
  )
  const safeSel = useMemo(() => ({ anchor: clampPos(sel.anchor), focus: clampPos(sel.focus) }), [sel, clampPos])
  const range = rangeOf(safeSel)
  const active = safeSel.focus

  const editable = useCallback(
    (r: number, c: number) => !!rows[r] && !!lessons[c] && modeOf(lessons[c]) === 'edit',
    [rows, lessons, modeOf],
  )
  const valueAt = useCallback(
    (r: number, c: number) => grades.get(gradeKey(rows[r].student.id, lessons[c].id)) ?? null,
    [grades, rows, lessons],
  )

  // Selection stats for the status bar.
  useEffect(() => {
    if (!rows.length || !lessons.length) return onStats({ count: 0, filled: 0, sum: 0, avg: null })
    let count = 0
    let filled = 0
    let sum = 0
    for (let r = range.r0; r <= range.r1; r++)
      for (let c = range.c0; c <= range.c1; c++) {
        count++
        const v = valueAt(r, c)
        if (v != null) {
          filled++
          sum += v
        }
      }
    onStats({ count, filled, sum, avg: filled ? sum / filled : null })
  }, [range.r0, range.r1, range.c0, range.c1, valueAt, rows.length, lessons.length, onStats])

  const scrollTo = (p: Pos) => {
    rowV.scrollToIndex(p.r, { align: 'auto' })
    colV.scrollToIndex(p.c, { align: 'auto' })
  }
  const select = (focus: Pos, extend = false) => {
    const f = clampPos(focus)
    setSel((s) => (extend ? { anchor: s.anchor, focus: f } : { anchor: f, focus: f }))
    scrollTo(f)
  }
  const focusGrid = () => scrollRef.current?.focus({ preventScroll: true })

  const startEdit = (draft?: string) => {
    if (!editable(active.r, active.c)) return
    const v = valueAt(active.r, active.c)
    setEditing({ ...active, draft: draft ?? (v == null ? '' : String(v)) })
  }

  const commitEdit = (move?: Pos) => {
    if (editing) {
      const v = parseScore(editing.draft)
      if (v !== undefined && v !== valueAt(editing.r, editing.c)) {
        onCommit([{ studentId: rows[editing.r].student.id, lessonId: lessons[editing.c].id, value: v }])
      }
      setEditing(null)
    }
    if (move) select(move)
    focusGrid()
  }

  const clearRange = () => {
    const changes: GradeChange[] = []
    for (let r = range.r0; r <= range.r1; r++)
      for (let c = range.c0; c <= range.c1; c++)
        if (editable(r, c) && valueAt(r, c) != null)
          changes.push({ studentId: rows[r].student.id, lessonId: lessons[c].id, value: null })
    if (changes.length) onCommit(changes)
  }

  const pasteText = (text: string) => {
    if (!rows.length || !lessons.length) return
    let block = parseTsv(text)
    // A single copied value fills the whole selected range, like Excel.
    if (block.length === 1 && block[0].length === 1 && (range.r1 > range.r0 || range.c1 > range.c0)) {
      block = Array.from({ length: range.r1 - range.r0 + 1 }, () => Array(range.c1 - range.c0 + 1).fill(block[0][0]))
    }
    const changes: GradeChange[] = []
    let skipped = 0
    const r1 = Math.min(maxR, range.r0 + block.length - 1)
    const c1 = Math.min(maxC, range.c0 + Math.max(...block.map((b) => b.length)) - 1)
    block.forEach((line, i) =>
      line.forEach((raw, j) => {
        const r = range.r0 + i
        const c = range.c0 + j
        if (r > maxR || c > maxC) return
        const v = parseScore(raw)
        if (v === undefined || !editable(r, c)) return void skipped++
        if (v !== valueAt(r, c)) changes.push({ studentId: rows[r].student.id, lessonId: lessons[c].id, value: v })
      }),
    )
    if (changes.length) onCommit(changes)
    setSel({ anchor: { r: range.r0, c: range.c0 }, focus: { r: r1, c: c1 } })
    setPasted({ r0: range.r0, c0: range.c0, r1, c1, count: changes.length, skipped })
  }

  useImperativeHandle(ref, () => ({ pasteText }))

  useEffect(() => {
    if (!pasted) return
    const t = setTimeout(() => setPasted(null), 6000)
    return () => clearTimeout(t)
  }, [pasted])

  useEffect(() => {
    const up = () => (dragging.current = false)
    window.addEventListener('mouseup', up)
    return () => window.removeEventListener('mouseup', up)
  }, [])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (editing || !rows.length) return
    const mod = e.metaKey || e.ctrlKey
    const page = Math.max(1, Math.floor((scrollRef.current?.clientHeight ?? 400) / ROW_H) - 2)
    const moves: Record<string, Pos> = {
      ArrowUp: { r: mod ? 0 : active.r - 1, c: active.c },
      ArrowDown: { r: mod ? maxR : active.r + 1, c: active.c },
      ArrowLeft: { r: active.r, c: mod ? 0 : active.c - 1 },
      ArrowRight: { r: active.r, c: mod ? maxC : active.c + 1 },
      PageUp: { r: active.r - page, c: active.c },
      PageDown: { r: active.r + page, c: active.c },
      Home: { r: mod ? 0 : active.r, c: 0 },
      End: { r: mod ? maxR : active.r, c: maxC },
    }
    if (moves[e.key]) {
      e.preventDefault()
      return select(moves[e.key], e.shiftKey)
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      return select({ r: active.r, c: active.c + (e.shiftKey ? -1 : 1) })
    }
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      setPasted(null)
      return onUndo()
    }
    if (mod && e.key.toLowerCase() === 'a') {
      e.preventDefault()
      return setSel({ anchor: { r: 0, c: 0 }, focus: { r: maxR, c: maxC } })
    }
    if (mod) return // let copy / paste events fire
    if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault()
      return startEdit()
    }
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault()
      return clearRange()
    }
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault()
      return startEdit(e.key)
    }
  }

  const onCopy = (e: ClipboardEvent<HTMLDivElement>) => {
    if (editing) return
    e.preventDefault()
    const out: (number | null)[][] = []
    for (let r = range.r0; r <= range.r1; r++) {
      const line: (number | null)[] = []
      for (let c = range.c0; c <= range.c1; c++) line.push(valueAt(r, c))
      out.push(line)
    }
    e.clipboardData.setData('text/plain', toTsv(out))
  }

  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    if (editing) return
    e.preventDefault()
    pasteText(e.clipboardData.getData('text/plain'))
  }

  // Stable handlers for memoised rows: they read the latest closures through a ref.
  const latest = useRef({
    down: (_r: number, _c: number, _shift: boolean) => {},
    enter: (_r: number, _c: number) => {},
    dbl: (_r: number, _c: number) => {},
  })
  latest.current = {
    down: (r, c, shift) => {
      focusGrid()
      if (editing) commitEdit()
      dragging.current = true
      setSel((s) => (shift ? { anchor: s.anchor, focus: { r, c } } : { anchor: { r, c }, focus: { r, c } }))
    },
    enter: (r, c) => {
      if (dragging.current) setSel((s) => ({ anchor: s.anchor, focus: { r, c } }))
    },
    dbl: (r, c) => {
      if (editable(r, c)) setEditing({ r, c, draft: String(valueAt(r, c) ?? '') })
    },
  }
  const onCellDown = useCallback((r: number, c: number, shift: boolean) => latest.current.down(r, c, shift), [])
  const onCellEnter = useCallback((r: number, c: number) => latest.current.enter(r, c), [])
  const onCellDouble = useCallback((r: number, c: number) => latest.current.dbl(r, c), [])

  const vRows = rowV.getVirtualItems()
  const vColItems = colV.getVirtualItems()
  const vColKey = vColItems.map((v) => v.index).join(',')
  const vCols = useMemo(() => (vColKey ? vColKey.split(',').map(Number) : []), [vColKey])
  const lessonsW = lessons.length * colWidth
  const leftPad = vColItems.length ? vColItems[0].start - NAME_W : 0
  const rightPad = vColItems.length ? NAME_W + lessonsW - vColItems[vColItems.length - 1].end : lessonsW

  const presenceRow = presence ? rows.findIndex((r) => r.student.id === presence.studentId) : -1
  const presenceCol = presence ? lessons.findIndex((l) => l.id === presence.lessonId) : -1
  const box = (r: number, c: number, r1 = r, c1 = c) => ({
    top: HEAD_H + r * ROW_H,
    left: NAME_W + c * colWidth,
    width: (c1 - c + 1) * colWidth,
    height: (r1 - r + 1) * ROW_H,
  })

  return (
    <div
      ref={scrollRef}
      tabIndex={0}
      role="grid"
      aria-rowcount={rows.length}
      aria-colcount={lessons.length}
      onKeyDown={onKeyDown}
      onCopy={onCopy}
      onPaste={onPaste}
      className="relative min-h-0 flex-1 overflow-auto outline-none select-none"
    >
      <div className="relative min-w-full" style={{ width: colV.getTotalSize(), height: rowV.getTotalSize() }}>
        {/* Header */}
        <div className="sticky top-0 z-20 flex border-b bg-surface" style={{ height: HEAD_H }}>
          <div
            className="sticky left-0 z-10 flex shrink-0 items-end bg-surface pr-2.5 pb-[7px] pl-[42px] text-xs font-medium text-zinc-500 shadow-[inset_-1px_0_0_#e4e4e7,4px_0_8px_-6px_rgba(0,0,0,.18)]"
            style={{ width: NAME_W }}
          >
            Student
          </div>
          <div className="shrink-0" style={{ width: leftPad }} />
          {vColItems.map((vc) => {
            const l = lessons[vc.index]
            const mode = modeOf(l)
            const focus = vc.index === active.c
            return (
              <div
                key={vc.key}
                title={`L${l.number} · ${l.title}`}
                className={cn(
                  'flex shrink-0 flex-col items-end justify-center overflow-hidden border-r border-[#ececef] px-[5px] leading-[1.3] text-zinc-900',
                  mode === 'locked' && 'hatch text-zinc-500',
                  mode === 'future' && 'text-zinc-400',
                  focus && 'bg-[#eff6ff] text-[#1d4ed8]',
                )}
                style={{ width: colWidth }}
              >
                <span className="flex items-baseline gap-0.5 text-xs font-semibold whitespace-nowrap">
                  <span>L{l.number}</span>
                  {l.weight > 1 && <span className="text-[9.5px] font-medium text-zinc-500">×{l.weight}</span>}
                </span>
                <span className="text-[10.5px] whitespace-nowrap text-zinc-400">{l.date}</span>
              </div>
            )
          })}
          <div className="shrink-0 grow" style={{ width: rightPad }} />
          <div
            className="sticky z-10 flex shrink-0 flex-col items-end justify-center bg-surface px-2.5 leading-[1.3] shadow-[inset_1px_0_0_#e4e4e7,-4px_0_8px_-6px_rgba(0,0,0,.18)]"
            style={{ width: TOTAL_W, right: OUTCOME_W }}
          >
            <span className="text-xs font-semibold">Total</span>
            <span className="text-[10.5px] text-zinc-400">{totalSub}</span>
          </div>
          <div
            className="sticky right-0 z-10 flex shrink-0 flex-col justify-center border-l border-[#ececef] bg-surface px-2.5 leading-[1.3]"
            style={{ width: OUTCOME_W }}
          >
            <span className="text-xs font-semibold">Outcome</span>
            <span className="text-[10.5px] text-zinc-400">{outcomeSub}</span>
          </div>
        </div>

        {/* Rows */}
        {vRows.map((vr) => {
          const row = rows[vr.index]
          return (
            <GridRow
              key={row.student.id}
              top={vr.start}
              rowIndex={vr.index}
              row={row}
              lessons={lessons}
              vCols={vCols}
              leftPad={leftPad}
              rightPad={rightPad}
              colWidth={colWidth}
              grades={grades}
              modeOf={modeOf}
              gradedLessons={gradedLessons}
              saving={saving}
              failed={failed}
              activeRow={active.r === vr.index}
              range={range.r0 <= vr.index && range.r1 >= vr.index ? range : null}
              onCellDown={onCellDown}
              onCellEnter={onCellEnter}
              onCellDouble={onCellDouble}
            />
          )
        })}

        {/* Overlays (content coordinates; sticky columns paint over them) */}
        {rows.length > 0 && lessons.length > 0 && (
          <div
            className="pointer-events-none absolute z-[5] shadow-[inset_0_0_0_2px_#2563eb]"
            style={box(active.r, active.c)}
          >
            {!editing && editable(active.r, active.c) && (
              <span className="absolute -right-1 -bottom-1 size-[7px] border-[1.5px] border-white bg-presence" />
            )}
          </div>
        )}
        {pasted && (
          <>
            <div
              className="pointer-events-none absolute z-[5] border-[1.5px] border-dashed border-presence"
              style={box(pasted.r0, pasted.c0, pasted.r1, pasted.c1)}
            />
            <div
              className="absolute z-[7] flex h-6 items-center gap-2 rounded-md border border-[#bfdbfe] bg-white px-2 text-xs whitespace-nowrap text-[#1d4ed8] shadow-[0_4px_12px_-4px_rgba(37,99,235,.25)]"
              style={{ top: HEAD_H + pasted.r0 * ROW_H + 4, left: NAME_W + (pasted.c1 + 1) * colWidth + 7 }}
            >
              {pasted.count} cell{pasted.count === 1 ? '' : 's'} pasted
              {pasted.skipped > 0 && <span className="text-amber-700">· {pasted.skipped} skipped</span>}
              <button className="text-zinc-500 hover:text-zinc-900" onMouseDown={(e) => e.stopPropagation()} onClick={() => (setPasted(null), onUndo())}>
                Undo
              </button>
              <span className="kbd border-zinc-200 text-zinc-500">Ctrl+Z</span>
            </div>
          </>
        )}
        {presence && presenceRow >= 0 && presenceCol >= 0 && (
          <div className="pointer-events-none absolute z-[6] shadow-[inset_0_0_0_2px_#2563eb] transition-all duration-300" style={box(presenceRow, presenceCol)}>
            <span className="absolute -top-[17px] -left-0.5 flex h-4 items-center rounded-[3px_3px_3px_0] bg-presence px-1.5 text-[10.5px] font-medium whitespace-nowrap text-white">
              {presence.name}
            </span>
          </div>
        )}
        {editing && (
          <input
            autoFocus
            inputMode="numeric"
            className="absolute z-[8] bg-white px-2 text-right text-[13px] tabular-nums shadow-[inset_0_0_0_2px_#2563eb,0_4px_12px_-4px_rgba(37,99,235,.35)] outline-none"
            style={box(editing.r, editing.c)}
            value={editing.draft}
            onChange={(e) => setEditing({ ...editing, draft: e.target.value })}
            onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
            onBlur={() => commitEdit()}
            onKeyDown={(e) => {
              e.stopPropagation()
              if (e.key === 'Enter') {
                e.preventDefault()
                commitEdit({ r: editing.r + (e.shiftKey ? -1 : 1), c: editing.c })
              } else if (e.key === 'Tab') {
                e.preventDefault()
                commitEdit({ r: editing.r, c: editing.c + (e.shiftKey ? -1 : 1) })
              } else if (e.key === 'Escape') {
                setEditing(null)
                focusGrid()
              }
            }}
          />
        )}
      </div>
    </div>
  )
}

type RowProps = {
  top: number
  rowIndex: number
  row: SheetRow
  lessons: Lesson[]
  vCols: number[]
  leftPad: number
  rightPad: number
  colWidth: number
  grades: GradeMap
  modeOf: (l: Lesson) => CellMode
  gradedLessons: Set<string>
  saving: Set<string>
  failed: Set<string>
  activeRow: boolean
  range: Range | null
  onCellDown: (r: number, c: number, shift: boolean) => void
  onCellEnter: (r: number, c: number) => void
  onCellDouble: (r: number, c: number) => void
}

const GridRow = memo(function GridRow({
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
}: RowProps) {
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
