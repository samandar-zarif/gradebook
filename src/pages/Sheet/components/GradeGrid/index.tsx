import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react'
import { ActiveCell, CellEditor, GridHeader, GridRow, PasteBadge, PresenceCursor } from './components'
import { ROW_H } from './constants'
import { useActiveCell, useGridCommands, useGridVirtual, useSelectionStats, useStableCellHandlers } from './hooks'
import type { TEditing, TGradeGridProps, TPasted, TPos, TSel } from './types'
import { boxOf, handleGridKey, parseScore, rangeOf } from './utils'

export function GradeGrid(props: TGradeGridProps) {
  const { rows, lessons, grades, colWidth, modeOf, gradedLessons, saving, failed, presence, initialCol = 0, onCommit, onUndo, onStats, onActive, ref } = props
  const scrollRef = useRef<HTMLDivElement>(null)
  const [sel, setSel] = useState<TSel>({ anchor: { r: 0, c: initialCol }, focus: { r: 0, c: initialCol } })
  const [editing, setEditing] = useState<TEditing | null>(null)
  // The edit last committed: a mouse-down on another cell and the input's blur both commit the same edit
  const committed = useRef<TEditing | null>(null)
  const [pasted, setPasted] = useState<TPasted | null>(null)
  const dragging = useRef(false)
  const { rowV, colV, vRows, vColItems, vCols, leftPad, rightPad } = useGridVirtual(scrollRef, rows.length, lessons.length, colWidth, initialCol)

  // Keep the selection inside the grid when filters shrink it.
  const maxR = rows.length - 1
  const maxC = lessons.length - 1
  const clampPos = useCallback(
    (p: TPos): TPos => ({ r: Math.max(0, Math.min(maxR, p.r)), c: Math.max(0, Math.min(maxC, p.c)) }),
    [maxR, maxC],
  )
  const safeSel = useMemo(() => ({ anchor: clampPos(sel.anchor), focus: clampPos(sel.focus) }), [sel, clampPos])
  const range = rangeOf(safeSel)
  const active = safeSel.focus

  const { editable, valueAt, clearRange, pasteText, copyText } = useGridCommands({
    rows, lessons, grades, modeOf, range, maxR, maxC, onCommit, setSel, setPasted,
  })
  useSelectionStats(range, valueAt, rows.length, lessons.length, onStats)
  useActiveCell({ rows, lessons, active, onActive })

  const select = (focus: TPos, extend = false) => {
    const f = clampPos(focus)
    setSel((s) => (extend ? { anchor: s.anchor, focus: f } : { anchor: f, focus: f }))
    rowV.scrollToIndex(f.r, { align: 'auto' })
    colV.scrollToIndex(f.c, { align: 'auto' })
  }
  const focusGrid = () => scrollRef.current?.focus({ preventScroll: true })

  const startEdit = (draft?: string) => {
    if (!editable(active.r, active.c)) return
    const v = valueAt(active.r, active.c)
    setEditing({ ...active, draft: draft ?? (v == null ? '' : String(v)) })
  }

  const commitEdit = (move?: TPos) => {
    if (editing && committed.current !== editing) {
      committed.current = editing
      const v = parseScore(editing.draft)
      if (v !== undefined && v !== valueAt(editing.r, editing.c)) {
        onCommit([{ studentId: rows[editing.r].student.id, lessonId: lessons[editing.c].id, value: v }])
      }
      setEditing(null)
    }
    if (move) select(move)
    focusGrid()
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
    handleGridKey(e, {
      active,
      maxR,
      maxC,
      page: Math.max(1, Math.floor((scrollRef.current?.clientHeight ?? 400) / ROW_H) - 2),
      select,
      selectAll: () => setSel({ anchor: { r: 0, c: 0 }, focus: { r: maxR, c: maxC } }),
      undo: () => (setPasted(null), onUndo()),
      startEdit,
      clearRange,
    })
  }

  const onCopy = (e: ClipboardEvent<HTMLDivElement>) => {
    if (editing) return
    e.preventDefault()
    e.clipboardData.setData('text/plain', copyText())
  }

  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    if (editing) return
    e.preventDefault()
    pasteText(e.clipboardData.getData('text/plain'))
  }

  const { onCellDown, onCellEnter, onCellDouble } = useStableCellHandlers({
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
  })

  const presenceRow = presence ? rows.findIndex((r) => r.student.id === presence.studentId) : -1
  const presenceCol = presence ? lessons.findIndex((l) => l.id === presence.lessonId) : -1
  const box = (r: number, c: number, r1 = r, c1 = c) => boxOf(colWidth, r, c, r1, c1)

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
        <GridHeader
          lessons={lessons}
          vColItems={vColItems}
          leftPad={leftPad}
          rightPad={rightPad}
          colWidth={colWidth}
          modeOf={modeOf}
          activeCol={active.c}
          totalSub={props.totalSub}
          outcomeSub={props.outcomeSub}
        />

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
        {rows.length > 0 && lessons.length > 0 && <ActiveCell box={box(active.r, active.c)} handle={!editing && editable(active.r, active.c)} />}
        {pasted && (
          <PasteBadge pasted={pasted} box={box(pasted.r0, pasted.c0, pasted.r1, pasted.c1)} colWidth={colWidth} onUndo={() => (setPasted(null), onUndo())} />
        )}
        {presence && presenceRow >= 0 && presenceCol >= 0 && <PresenceCursor name={presence.name} box={box(presenceRow, presenceCol)} />}
        {editing && (
          <CellEditor
            key={`${editing.r}:${editing.c}`}
            editing={editing}
            box={box(editing.r, editing.c)}
            onDraft={(draft) => setEditing({ ...editing, draft })}
            onCommit={commitEdit}
            onCancel={() => {
              setEditing(null)
              focusGrid()
            }}
          />
        )}
      </div>
    </div>
  )
}

export type { TActiveCell, TCellMode, TGradeGridHandle, TSelectionStats } from './types'
