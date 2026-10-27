import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown, CircleAlert, Ellipsis, Lock, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useBands, useCan, useClosePeriod, useCourses, useSaveBands, useSheet } from '@/data/queries'
import { BAND_META, BAND_ORDER, bandFor, findBandIssues, formatRange, type BandIssue } from '@/data/scoring'
import type { SheetData, ThresholdBand } from '@/data/types'
import { canAccessCourse, useRole } from '@/lib/role'
import { cn } from '@/lib/utils'
import { usePeriodSummary } from '../sheet/model'
import { BandBar, type Edge } from './BandBar'
import { CloseMonthDialog } from './CloseMonthDialog'
import { bandsFormSchema, type BandsForm } from './schema'

const COLS = 'grid grid-cols-[170px_80px_80px_minmax(0,1fr)_110px_36px]'

export function ThresholdsPage() {
  const { courseId = '' } = useParams()
  const { role } = useRole()
  const sheet = useSheet(courseId)
  const bands = useBands(courseId)
  if (!canAccessCourse(role, courseId)) return <Navigate to="/courses" replace />
  if (!sheet.data || !bands.data) return <div className="p-7 text-zinc-400">Loading…</div>
  return <Thresholds key={courseId} sheet={sheet.data} saved={bands.data} />
}

function Thresholds({ sheet, saved }: { sheet: SheetData; saved: ThresholdBand[] }) {
  const { role } = useRole()
  const navigate = useNavigate()
  const { data: courses = [] } = useCourses(role.assignedCourses)
  const canEdit = useCan('edit_thresholds')
  const canClose = useCan('close_month')
  const courseId = sheet.course.id
  const period = sheet.periods.find((p) => p.status === 'open') ?? sheet.periods.filter((p) => p.status === 'closed').at(-1)!

  const form = useForm<BandsForm>({
    resolver: zodResolver(bandsFormSchema),
    defaultValues: { bands: saved },
    mode: 'onChange',
  })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'bands' })
  const bands = useWatch({ control: form.control, name: 'bands' }) as ThresholdBand[]
  const issues = useMemo(() => findBandIssues(bands), [bands])
  const fieldErrors = form.formState.errors.bands
  const problemCount = issues.length + (Array.isArray(fieldErrors) ? fieldErrors.filter(Boolean).length : 0)

  const saveBands = useSaveBands(courseId)
  const onSave = form.handleSubmit((v) => saveBands.mutate(v.bands, { onSuccess: () => form.reset(v) }))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (canEdit) onSave()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Live: draft bands against the current totals. Side panel: saved bands.
  const draft = usePeriodSummary(sheet, period, bands)!
  const current = usePeriodSummary(sheet, period, saved)!
  const histogram = useMemo(() => {
    const bins = Array.from({ length: 20 }, () => 0)
    for (const r of draft.rows) if (r.total != null) bins[Math.min(19, Math.floor(r.total / 5))]++
    return bins.map((count, i) => {
      const b = bandFor(i * 5 + 2, bands)
      return { count, color: b ? BAND_META[b.kind].hist : '#fecaca' }
    })
  }, [draft.rows, bands])
  const countFor = (b: ThresholdBand) => draft.rows.filter((r) => r.total != null && Math.round(r.total) >= b.min && Math.round(r.total) <= b.max).length

  const setNum = (i: number, key: 'min' | 'max', v: number) =>
    form.setValue(`bands.${i}.${key}`, v, { shouldDirty: true, shouldValidate: true })

  const moveEdge = (edge: Edge, at: number) => {
    const v = Math.max(1, Math.min(100, at))
    if (edge.lower != null) setNum(edge.lower, 'max', v - 1)
    if (edge.upper != null) setNum(edge.upper, 'min', v)
  }

  const fix = fixFor(issues[0], bands)

  const [closeOpen, setCloseOpen] = useState(false)
  const close = useClosePeriod(courseId)
  const octLessons = draft.lessons
  const totalSegments = Object.values(current.counts).reduce((a, b) => a + b, 0) || 1

  return (
    <>
      <div className="flex h-[52px] shrink-0 items-center gap-3 border-b border-line px-6 text-zinc-500">
        <DropdownMenu>
          <DropdownMenuTrigger className="-ml-2 flex h-7 items-center gap-2 rounded-md border px-2 font-medium text-zinc-900 outline-none hover:bg-zinc-50">
            <span className="size-2 rounded-[2px]" style={{ background: sheet.course.color }} />
            {sheet.course.name}
            <ChevronDown className="size-3 text-zinc-500" strokeWidth={2.2} />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-72">
            {courses.map((c) => (
              <DropdownMenuItem key={c.id} onSelect={() => navigate(`/courses/${c.id}/thresholds`)} className="gap-2.5">
                <span className="size-2 rounded-[2px]" style={{ background: c.color }} />
                {c.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="text-zinc-300">/</span>
        <span className="font-medium text-zinc-900">Thresholds</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-start gap-5 overflow-auto px-7 py-[22px] lg:flex-row">
        <form onSubmit={onSave} className="flex w-full min-w-0 flex-1 flex-col rounded-[10px] border">
          <div className="flex items-start gap-3 px-5 pt-4">
            <div className="flex flex-1 flex-col gap-[3px]">
              <div className="text-base font-semibold">Outcome bands</div>
              <div className="text-zinc-500">Weighted monthly total, 0–100. Bars above show {period.label}'s current distribution.</div>
            </div>
            <div className="flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-zinc-700">
              Applies from <span className="font-medium text-zinc-900">{period.label}</span>
            </div>
          </div>

          <BandBar bands={bands} issues={issues} histogram={histogram} readOnly={!canEdit} onMoveEdge={moveEdge} />

          {!canEdit && (
            <div className="mx-5 mt-4 flex items-center gap-2 rounded-lg border bg-surface px-3 py-2.5 text-zinc-600">
              <Lock className="size-3.5" /> Read-only. Your role doesn't have <code className="font-mono text-xs">edit_thresholds</code> for this course.
            </div>
          )}

          {issues[0] && (
            <div className="mx-5 mt-4 flex items-center gap-2.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2.5">
              <CircleAlert className="size-4 shrink-0 text-red-600" />
              <div className="flex-1 text-[#7f1d1d]">
                <span className="font-semibold text-[#991b1b]">
                  {issues[0].type === 'gap' ? 'Gap' : 'Overlap'} at {formatRange(issues[0].from, issues[0].to)}.
                </span>{' '}
                {describeIssue(issues[0], draft.rows)}
                {issues.length > 1 && ` ${issues.length - 1} more problem${issues.length > 2 ? 's' : ''}.`}
              </div>
              {fix && canEdit && (
                <button
                  type="button"
                  onClick={() => setNum(fix.index, fix.key, fix.value)}
                  className="h-[26px] shrink-0 rounded-md border border-[#fecaca] bg-white px-2.5 text-xs font-medium text-[#991b1b] hover:bg-red-50"
                >
                  {fix.label}
                </button>
              )}
            </div>
          )}

          <div className="mx-5 mt-4 overflow-x-auto rounded-lg border">
            <div className="min-w-[600px]">
              <div className={cn(COLS, 'h-8 items-center rounded-t-lg border-b bg-surface px-1.5 text-xs font-medium text-zinc-500')}>
                <span className="pl-1.5">Outcome type</span>
                <span className="pl-1.5">Min</span>
                <span className="pl-1.5">Max</span>
                <span className="pl-1.5">Label</span>
                <span className="pr-1.5 text-right">Students · {period.month}</span>
                <span />
              </div>
              {fields.map((field, i) => {
                const b = bands[i] ?? field
                const err = Array.isArray(fieldErrors) ? fieldErrors[i] : undefined
                const issueMin = issues.some((x) => (x.type === 'gap' && x.to + 1 === b.min) || (x.type === 'overlap' && x.b === i))
                const issueMax = issues.some((x) => (x.type === 'gap' && x.from - 1 === b.max) || (x.type === 'overlap' && x.a === i))
                const input = 'h-[26px] w-full rounded-[5px] border px-2 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200 disabled:bg-transparent disabled:text-zinc-500'
                const bad = 'border-red-600 text-red-700 shadow-[0_0_0_3px_rgba(220,38,38,.15)]'
                return (
                  <div key={field.id} className={cn(COLS, 'h-9 items-center border-b border-line-soft px-1.5')}>
                    <div className="px-1">
                      <label className="relative flex h-[26px] items-center gap-2 rounded-[5px] border px-2 focus-within:ring-2 focus-within:ring-brand-200">
                        <span className="size-2.5 rounded-[3px]" style={{ background: BAND_META[b.kind].swatch }} />
                        <select
                          disabled={!canEdit}
                          {...form.register(`bands.${i}.kind`)}
                          className="flex-1 appearance-none bg-transparent outline-none"
                        >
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
                    <span className="pr-1.5 text-right">{countFor(b)}</span>
                    {canEdit ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger className="grid h-6 place-items-center rounded text-zinc-400 outline-none hover:bg-zinc-100">
                          <Ellipsis className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36">
                          <DropdownMenuItem variant="destructive" disabled={fields.length === 1} onSelect={() => remove(i)}>
                            Remove band
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <span />
                    )}
                  </div>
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

          {canEdit && (
            <div className="flex items-center justify-end gap-2.5 px-5 pt-3.5 pb-4">
              <span className="mr-auto text-zinc-500">
                {problemCount
                  ? `Fix ${problemCount} problem${problemCount === 1 ? '' : 's'} to save`
                  : saveBands.isPending
                    ? 'Saving…'
                    : form.formState.isDirty
                      ? 'Unsaved changes'
                      : saveBands.isSuccess
                        ? 'Saved'
                        : ''}
              </span>
              <Button type="button" variant="ghost" className="h-[30px] rounded-md px-3 text-[13px]" disabled={!form.formState.isDirty} onClick={() => form.reset()}>
                Discard
              </Button>
              <Button
                type="submit"
                className="h-[30px] gap-2 rounded-md px-3 text-[13px] disabled:opacity-40"
                disabled={!!problemCount || !form.formState.isDirty || saveBands.isPending}
              >
                Save bands <span className="kbd border-brand-400">⌘S</span>
              </Button>
            </div>
          )}
          {!canEdit && <div className="h-4" />}
        </form>

        {/* Month panel */}
        <aside className="flex w-full shrink-0 flex-col gap-3.5 rounded-[10px] border p-4 lg:w-80">
          <div className="flex items-center gap-2">
            <div className="flex-1 text-base font-semibold">{period.label}</div>
            {period.status === 'open' ? (
              <span className="flex h-[22px] items-center gap-1.5 rounded-[5px] border border-[#bbf7d0] bg-[#ecfdf3] px-2 text-xs font-medium text-[#15803d]">
                <span className="size-1.5 rounded-full bg-green-600" />
                Open
              </span>
            ) : (
              <span className="flex h-[22px] items-center gap-1.5 rounded-[5px] border bg-zinc-100 px-2 text-xs font-medium text-zinc-600">
                <Lock className="size-3" />
                Closed
              </span>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Stat label="Lessons graded" value={`${draft.graded.size} of ${octLessons.length}`} />
            <Stat
              label="Missing grades"
              value={<span className={current.missingStudents ? 'text-[#b45309]' : ''}>{current.missingStudents} students</span>}
            />
            <Stat label="Students" value={sheet.students.length} />
          </div>
          <div className="flex flex-col gap-2">
            <div className="text-xs text-zinc-500">{period.status === 'open' ? 'Projected outcomes' : 'Issued outcomes'}</div>
            <div className="flex h-2 gap-0.5 overflow-hidden rounded">
              {BAND_ORDER.map((k) => (
                <div key={k} style={{ width: `${(current.counts[k] / totalSegments) * 100}%`, background: BAND_META[k].swatch }} />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              {(['gift', 'none', 'warning', 'penalty'] as const).map((k) => (
                <span key={k} className="flex justify-between">
                  <span style={{ color: k === 'none' ? '#71717a' : BAND_META[k].text }}>{BAND_META[k].name}</span>
                  <span>{current.counts[k]}</span>
                </span>
              ))}
            </div>
          </div>
          {period.status === 'open' && canClose && (
            <Button className="h-[34px] rounded-md text-[13px]" onClick={() => setCloseOpen(true)}>
              <Lock className="size-[13px]" strokeWidth={2.2} />
              Close {period.label}…
            </Button>
          )}
          <div className="text-xs text-pretty text-zinc-500">
            {period.status === 'open'
              ? canClose
                ? 'Asks for one confirmation. The month becomes read-only.'
                : "Your role doesn't have close_month for this course."
              : `Closed ${period.closedAt} by ${period.closedBy}.`}
          </div>
        </aside>
      </div>

      {canClose && period.status === 'open' && (
        <CloseMonthDialog
          open={closeOpen}
          onOpenChange={setCloseOpen}
          course={sheet.course}
          period={period}
          counts={current.counts}
          missingStudents={current.missingStudents}
          pending={close.isPending}
          onOpenSheet={() => navigate(`/courses/${courseId}/sheet`)}
          onConfirm={() => close.mutate(period.id, { onSuccess: () => setCloseOpen(false) })}
        />
      )}
    </>
  )
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between">
      <span className="text-zinc-500">{label}</span>
      <span>{value}</span>
    </div>
  )
}

function describeIssue(issue: BandIssue, rows: { total: number | null }[]) {
  const n = rows.filter((r) => r.total != null && Math.round(r.total) >= issue.from && Math.round(r.total) <= issue.to).length
  const who = n === 0 ? 'No students currently sit there.' : `${n} student${n === 1 ? ' currently sits' : 's currently sit'} there.`
  return issue.type === 'gap'
    ? `No band covers a score of ${formatRange(issue.from, issue.to)}. ${who}`
    : `Two bands both cover ${formatRange(issue.from, issue.to)}. ${who}`
}

/** One-click fix for the first problem: stretch the band below a gap, or trim the band before an overlap. */
function fixFor(issue: BandIssue | undefined, bands: ThresholdBand[]) {
  if (!issue) return undefined
  if (issue.type === 'gap') {
    const below = bands.findIndex((b) => b.max === issue.from - 1)
    if (below !== -1) return { index: below, key: 'max' as const, value: issue.to, label: `Set ${BAND_META[bands[below].kind].name} max to ${issue.to}` }
    const above = bands.findIndex((b) => b.min === issue.to + 1)
    if (above !== -1) return { index: above, key: 'min' as const, value: issue.from, label: `Set ${BAND_META[bands[above].kind].name} min to ${issue.from}` }
    return undefined
  }
  const value = bands[issue.b].min - 1
  return { index: issue.a, key: 'max' as const, value, label: `Set ${BAND_META[bands[issue.a].kind].name} max to ${value}` }
}
