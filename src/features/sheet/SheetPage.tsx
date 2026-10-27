import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useMutationState } from '@tanstack/react-query'
import {
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
} from '@tanstack/react-table'
import { ChevronDown, CirclePlus, ClipboardPaste, Lock, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useBands, useCan, useClosePeriod, useCourses, useSaveGrades, useSheet } from '@/data/queries'
import { BAND_META, BAND_ORDER, gradeKey } from '@/data/scoring'
import type { BandKind, GradeChange, Lesson, Period, SheetData } from '@/data/types'
import { canAccessCourse, useRole } from '@/lib/role'
import { cn } from '@/lib/utils'
import { CloseMonthDialog } from '../thresholds/CloseMonthDialog'
import { GradeGrid, type CellMode, type GradeGridHandle, type SelectionStats } from './GradeGrid'
import { usePeriodSummary } from './model'

type Row = NonNullable<ReturnType<typeof usePeriodSummary>>['rows'][number]

const columns: ColumnDef<Row>[] = [
  { id: 'student', accessorFn: (r) => r.student.name, filterFn: 'includesString' },
  {
    id: 'outcome',
    accessorFn: (r) => r.outcome?.kind,
    filterFn: (row, id, kinds: BandKind[]) => kinds.includes(row.getValue(id)),
  },
  { id: 'missing', accessorFn: (r) => r.missing, filterFn: 'equals' },
]

const PRESENCE = [
  { initials: 'DK', name: 'Dilnoza' },
  { initials: 'MY', name: 'Madina' },
  { initials: 'JT', name: 'Jasur' },
]

export function SheetPage() {
  const { courseId = '' } = useParams()
  const { role } = useRole()
  if (!canAccessCourse(role, courseId)) return <Navigate to="/courses" replace />
  return <SheetLoader key={courseId} courseId={courseId} />
}

function SheetLoader({ courseId }: { courseId: string }) {
  const sheet = useSheet(courseId)
  const bands = useBands(courseId)
  if (sheet.isError) return <div className="p-8 text-zinc-500">Couldn't load this course.</div>
  if (!sheet.data || !bands.data) return <SheetSkeleton />
  return <Sheet sheet={sheet.data} bands={bands.data} />
}

function SheetSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="h-14 border-b border-line" />
      <div className="h-11 border-b" />
      <div className="flex flex-col gap-3 p-5">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="h-4 animate-pulse rounded bg-zinc-100" style={{ width: `${60 + ((i * 37) % 40)}%` }} />
        ))}
      </div>
    </div>
  )
}

function Sheet({ sheet, bands }: { sheet: SheetData; bands: NonNullable<ReturnType<typeof useBands>['data']> }) {
  const { role } = useRole()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const courseId = sheet.course.id
  const { data: courses = [] } = useCourses(role.assignedCourses)

  const defaultPeriod = sheet.periods.find((p) => p.status === 'open') ?? sheet.periods.filter((p) => p.status === 'closed').at(-1)!
  const period = sheet.periods.find((p) => p.month.toLowerCase() === params.get('period')) ?? defaultPeriod
  const isOpen = period.status === 'open'
  const canEdit = useCan('edit_grades') && isOpen
  const canClose = useCan('close_month') && isOpen

  const summary = usePeriodSummary(sheet, period, bands)!

  // Open period: show every lesson so earlier months stay visible as locked context.
  // Closed period: only that month's lessons.
  const lessons = useMemo(() => (isOpen ? sheet.lessons : summary.lessons), [isOpen, sheet.lessons, summary.lessons])
  const periodById = useMemo(() => new Map(sheet.periods.map((p) => [p.id, p])), [sheet.periods])
  const modeOf = useCallback(
    (l: Lesson): CellMode => {
      const p = periodById.get(l.periodId) as Period
      if (p.status === 'not_started') return 'future'
      if (p.status === 'closed' || !canEdit) return 'locked'
      return 'edit'
    },
    [periodById, canEdit],
  )
  const initialCol = Math.max(0, lessons.findIndex((l) => l.periodId === period.id))

  // Filters → TanStack Table column filters
  const [search, setSearch] = useState('')
  const [outcomes, setOutcomes] = useState<BandKind[]>([])
  const [missingOnly, setMissingOnly] = useState(false)
  const columnFilters = useMemo<ColumnFiltersState>(
    () => [
      ...(search ? [{ id: 'student', value: search }] : []),
      ...(outcomes.length ? [{ id: 'outcome', value: outcomes }] : []),
      ...(missingOnly ? [{ id: 'missing', value: true }] : []),
    ],
    [search, outcomes, missingOnly],
  )
  const table = useReactTable({
    data: summary.rows,
    columns,
    state: { columnFilters },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getRowId: (r) => r.student.id,
  })
  const filteredRows = table.getRowModel().rows
  const gridRows = useMemo(() => filteredRows.map((r) => r.original), [filteredRows])

  // Saving / failed / undo
  const save = useSaveGrades(courseId)
  const pendingBatches = useMutationState({
    filters: { mutationKey: ['saveGrades', courseId], status: 'pending' },
    select: (m) => m.state.variables as GradeChange[],
  })
  const saving = useMemo(() => new Set(pendingBatches.flat().map((c) => gradeKey(c.studentId, c.lessonId))), [pendingBatches])
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const [failure, setFailure] = useState<{ changes: GradeChange[]; title: string; detail: string } | null>(null)
  const undoStack = useRef<GradeChange[][]>([])

  const describe = (changes: GradeChange[], message: string) => {
    if (changes.length === 1) {
      const c = changes[0]
      const s = sheet.students.find((x) => x.id === c.studentId)
      const l = sheet.lessons.find((x) => x.id === c.lessonId)
      const prev = sheet.grades.get(gradeKey(c.studentId, c.lessonId))
      return `${s?.name} · L${l?.number} rolled back to ${prev ?? 'empty'}. ${message}`
    }
    return `${changes.length} cells rolled back. ${message}`
  }

  const send = (changes: GradeChange[]) => {
    const keys = changes.map((c) => gradeKey(c.studentId, c.lessonId))
    setFailed((f) => {
      if (!keys.some((k) => f.has(k))) return f
      const next = new Set(f)
      keys.forEach((k) => next.delete(k))
      return next
    })
    save.mutate(changes, {
      onError: (err) => {
        setFailed((f) => new Set([...f, ...keys]))
        setFailure({ changes, title: 'Save failed', detail: describe(changes, err.message) })
      },
    })
  }

  const commit = (changes: GradeChange[]) => {
    undoStack.current.push(
      changes.map((c) => ({ ...c, value: sheet.grades.get(gradeKey(c.studentId, c.lessonId)) ?? null })),
    )
    if (undoStack.current.length > 50) undoStack.current.shift()
    send(changes)
  }
  const undo = () => {
    if (!canEdit) return
    const batch = undoStack.current.pop()
    if (batch) send(batch)
  }
  // Undo history belongs to one open period; drop it when the period changes or closes.
  useEffect(() => {
    undoStack.current = []
  }, [period.id, period.status])

  const [stats, setStats] = useState<SelectionStats>({ count: 0, filled: 0, sum: 0, avg: null })
  const gridRef = useRef<GradeGridHandle>(null)

  // Simulated Realtime presence: Madina moves around the top of the open month.
  const editableLessons = useMemo(() => summary.lessons.filter((l) => summary.graded.has(l.id)), [summary])
  const [presenceAt, setPresenceAt] = useState({ r: 13, c: 6 })
  useEffect(() => {
    if (!isOpen) return
    const t = setInterval(() => setPresenceAt({ r: Math.floor(Math.random() * 18), c: Math.floor(Math.random() * Math.max(1, editableLessons.length)) }), 4000)
    return () => clearInterval(t)
  }, [isOpen, editableLessons.length])
  const presence =
    isOpen && editableLessons.length && sheet.students[presenceAt.r]
      ? { name: 'Madina', studentId: sheet.students[presenceAt.r].id, lessonId: editableLessons[presenceAt.c % editableLessons.length].id }
      : undefined

  const [closeOpen, setCloseOpen] = useState(false)
  const close = useClosePeriod(courseId)

  const searchRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(target.tagName)) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const exportCsv = () => {
    const ls = summary.lessons
    const head = ['Student', ...ls.map((l) => `L${l.number}`), 'Total', 'Outcome']
    const body = summary.rows.map((r) => [
      r.student.name,
      ...ls.map((l) => sheet.grades.get(gradeKey(r.student.id, l.id)) ?? ''),
      r.total ?? '',
      r.outcome ? BAND_META[r.outcome.kind].name : '',
    ])
    const csv = [head, ...body].map((line) => line.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `${sheet.course.name} – ${period.label}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const statusText = saving.size
    ? { text: `Saving ${saving.size} cell${saving.size === 1 ? '' : 's'}…`, cls: 'text-zinc-500', dot: 'bg-zinc-400 animate-pulse' }
    : failed.size
      ? { text: `${failed.size} change${failed.size === 1 ? '' : 's'} not saved`, cls: 'text-red-700', dot: 'bg-red-600' }
      : { text: 'All changes saved', cls: 'text-green-700', dot: 'bg-green-600' }

  return (
    <>
      {/* Header */}
      <div className="flex h-14 shrink-0 items-center gap-3.5 border-b border-line pr-4 pl-5">
        <div className="flex min-w-0 flex-col gap-px">
          <div className="text-[11.5px] text-zinc-500">
            <Link to="/courses" className="hover:text-zinc-900">
              Courses
            </Link>{' '}
            / Sheet
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger className="-ml-1.5 flex items-center gap-1.5 truncate rounded-md px-1.5 py-px text-base font-semibold tracking-[-0.01em] outline-none hover:bg-zinc-100">
              {sheet.course.name}
              <ChevronDown className="size-3.5 text-zinc-500" strokeWidth={2.2} />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-72">
              {courses.map((c) => (
                <DropdownMenuItem key={c.id} onSelect={() => navigate(`/courses/${c.id}/sheet`)} className="gap-2.5">
                  <span className="size-2 rounded-[2px]" style={{ background: c.color }} />
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-xs text-zinc-400">{c.studentCount}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <span className="hidden pt-3.5 text-xs text-zinc-500 lg:inline">
          {sheet.students.length} students · {sheet.lessons.length} lessons
        </span>
        <div className="flex-1" />
        {isOpen && (
          <div className="hidden items-center gap-2 sm:flex">
            <div className="flex gap-1">
              {PRESENCE.map((p) => (
                <span
                  key={p.initials}
                  title={p.name}
                  className="grid size-[26px] place-items-center rounded-full bg-[#eff6ff] text-[10px] font-semibold text-[#1d4ed8] shadow-[0_0_0_2px_#fff,0_0_0_3.5px_#2563eb]"
                >
                  {p.initials}
                </span>
              ))}
            </div>
            <span className="ml-1 text-xs text-[#1d4ed8]">{PRESENCE.length} editing</span>
            <div className="h-5 w-px bg-zinc-200" />
          </div>
        )}
        <Button variant="outline" className="h-[30px] rounded-md px-3 text-[13px]" onClick={exportCsv}>
          Export
        </Button>
        {canClose && (
          <Button className="h-[30px] rounded-md px-3 text-[13px]" onClick={() => setCloseOpen(true)}>
            <Lock className="size-[13px]" strokeWidth={2.2} />
            Close month
          </Button>
        )}
      </div>

      {/* Toolbar */}
      <div className="relative z-20 flex h-11 shrink-0 items-center gap-2 overflow-x-auto border-b pr-4 pl-5">
        <div className="flex h-7 shrink-0 items-center rounded-[7px] bg-zinc-100 p-0.5">
          {sheet.periods
            .filter((p) => p.status !== 'not_started')
            .map((p) => {
              const selected = p.id === period.id
              return (
                <button
                  key={p.id}
                  onClick={() => setParams(p.id === defaultPeriod.id ? {} : { period: p.month.toLowerCase() })}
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
        <label className="ml-1.5 flex h-7 w-[248px] shrink-0 items-center gap-2 rounded-md border px-[9px] text-zinc-400 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-200">
          <Search className="size-[13px]" />
          <input
            ref={searchRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && (setSearch(''), e.currentTarget.blur())}
            placeholder={`Search ${sheet.students.length} students`}
            className="min-w-0 flex-1 bg-transparent text-zinc-900 outline-none placeholder:text-zinc-400"
          />
          <span className="kbd border-zinc-200">/</span>
        </label>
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
                onCheckedChange={(on) => setOutcomes((o) => (on ? [...o, k] : o.filter((x) => x !== k)))}
              >
                <span className="size-2.5 rounded-[3px]" style={{ background: BAND_META[k].swatch }} />
                {BAND_META[k].name}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {isOpen && (
          <button
            onClick={() => setMissingOnly((m) => !m)}
            className={cn(
              'flex h-7 shrink-0 items-center gap-1.5 rounded-md border bg-surface px-2.5 text-zinc-700 hover:bg-zinc-100',
              missingOnly && 'border-amber-300 bg-amber-50 text-amber-900',
            )}
          >
            Missing grades
            <span className={cn('rounded bg-zinc-200 px-[5px] text-[11px]', missingOnly && 'bg-amber-200')}>{summary.missingStudents}</span>
          </button>
        )}
        <div className="flex-1" />
        {canEdit && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={async () => {
                  try {
                    gridRef.current?.pasteText(await navigator.clipboard.readText())
                  } catch {
                    /* clipboard permission denied: Ctrl+V on the grid still works */
                  }
                }}
                className="flex h-7 shrink-0 items-center gap-1.5 rounded-md border bg-zinc-100 px-2.5 hover:bg-zinc-200"
              >
                <ClipboardPaste className="size-[13px]" />
                Paste
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" align="end" className="flex items-center gap-2 bg-zinc-900 text-xs">
              Paste from Excel <span className="kbd border-zinc-700 text-zinc-300">Ctrl+V</span>
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {period.status === 'closed' && (
        <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-[#fde68a] bg-[#fffbeb] px-5 py-2 text-[#78350f]">
          <Lock className="size-[15px] text-[#b45309]" strokeWidth={2.2} />
          <span className="font-semibold">{period.label} is closed and read-only. Only a platform admin can change grades.</span>
          <div className="flex-1" />
          <span className="text-[12.5px] text-[#92400e]">
            Closed {period.closedAt} by {period.closedBy}
          </span>
          <Link to="/audit" className="font-medium underline underline-offset-3">
            View audit log
          </Link>
        </div>
      )}

      <GradeGrid
        key={period.id}
        ref={gridRef}
        rows={gridRows}
        lessons={lessons}
        grades={sheet.grades}
        colWidth={isOpen ? 50 : 66}
        modeOf={modeOf}
        gradedLessons={summary.graded}
        saving={saving}
        failed={failed}
        presence={presence}
        totalSub={isOpen ? 'weighted' : 'final'}
        outcomeSub={isOpen ? 'projected' : 'issued'}
        initialCol={initialCol}
        onCommit={commit}
        onUndo={undo}
        onStats={setStats}
      />
      {gridRows.length === 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 text-center text-zinc-500">No students match these filters.</div>
      )}

      {/* Status bar */}
      <div className="flex h-7 shrink-0 items-center gap-2 border-t bg-surface px-3.5 text-[11.5px] text-zinc-500">
        {isOpen ? (
          <>
            <span className="text-[#1d4ed8]">{PRESENCE.length} editors online</span>
            <span className="text-zinc-300">·</span>
            <span className={cn('flex items-center gap-[5px]', statusText.cls)}>
              <span className={cn('size-1.5 rounded-full', statusText.dot)} />
              {statusText.text}
            </span>
          </>
        ) : (
          <span>Read-only</span>
        )}
        <div className="flex-1" />
        <span>
          {[
            gridRows.length !== summary.rows.length && `${gridRows.length} of ${summary.rows.length} students`,
            stats.count > 1 &&
              `Selection: ${stats.count} cells${stats.avg != null ? ` · avg ${stats.avg.toFixed(1)} · sum ${stats.sum}` : ''}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>

      {failure && (
        <div className="fixed right-4 bottom-11 z-30 flex w-[340px] items-start gap-2.5 rounded-lg border border-[#fecaca] bg-white px-3 py-2.5 text-[13px] shadow-[0_12px_30px_-10px_rgba(24,24,27,.3)]">
          <span className="mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-red-600 text-[11px] font-bold text-white">!</span>
          <div className="flex flex-1 flex-col gap-0.5">
            <div className="font-semibold">{failure.title} - Retry</div>
            <div className="text-xs text-zinc-500">{failure.detail}</div>
          </div>
          <div className="flex flex-col gap-1">
            <Button
              variant="outline"
              className="h-[26px] rounded-md px-2.5 text-xs"
              onClick={() => {
                send(failure.changes)
                setFailure(null)
              }}
            >
              Retry
            </Button>
            <button className="text-[11px] text-zinc-400 hover:text-zinc-700" onClick={() => setFailure(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {canClose && (
        <CloseMonthDialog
          open={closeOpen}
          onOpenChange={setCloseOpen}
          course={sheet.course}
          period={period}
          counts={summary.counts}
          missingStudents={summary.missingStudents}
          pending={close.isPending}
          onOpenSheet={() => {
            setCloseOpen(false)
            setMissingOnly(true)
          }}
          onConfirm={() => close.mutate(period.id, { onSuccess: () => setCloseOpen(false) })}
        />
      )}
    </>
  )
}
