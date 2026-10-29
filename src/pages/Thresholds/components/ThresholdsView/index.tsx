import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock } from 'lucide-react'
import { useCourses } from '@/features/courses'
import {
  bandsFormSchema,
  CloseMonthDialog,
  findBandIssues,
  useClosePeriod,
  usePeriodSummary,
  useSaveBands,
  type TBandsForm,
} from '@/features/grading'
import { useCan } from '@/features/permissions'
import { useRole } from '@/shared/auth'
import { courseSheetPath } from '@/shared/constants'
import { useSaveShortcut } from '@/shared/hooks'
import type { TThresholdBand } from '@/shared/types'
import { countInBand, fixFor, histogram as histogramOf } from '../../utils'
import { BandBar, type TEdge } from '../BandBar'
import { BandIssueAlert } from '../BandIssueAlert'
import { BandsFormFooter } from '../BandsFormFooter'
import { BandsTable } from '../BandsTable'
import { MonthPanel } from '../MonthPanel'
import { ThresholdsHeader } from '../ThresholdsHeader'
import type { TThresholdsViewProps } from './types'

export function ThresholdsView({ sheet, saved }: TThresholdsViewProps) {
  const { role } = useRole()
  const navigate = useNavigate()
  const { data: courses = [] } = useCourses(role.assignedCourses)
  const canEdit = useCan('edit_thresholds')
  const canClose = useCan('close_month')
  const courseId = sheet.course.id
  const period = sheet.periods.find((p) => p.status === 'open') ?? sheet.periods.filter((p) => p.status === 'closed').at(-1)!

  const form = useForm<TBandsForm>({
    resolver: zodResolver(bandsFormSchema),
    defaultValues: { bands: saved },
    mode: 'onChange',
  })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'bands' })
  const bands = useWatch({ control: form.control, name: 'bands' }) as TThresholdBand[]
  const issues = useMemo(() => findBandIssues(bands), [bands])
  const fieldErrors = form.formState.errors.bands
  const problemCount = issues.length + (Array.isArray(fieldErrors) ? fieldErrors.filter(Boolean).length : 0)

  const saveBands = useSaveBands(courseId)
  const onSave = form.handleSubmit((v) => saveBands.mutate(v.bands, { onSuccess: () => form.reset(v) }))
  useSaveShortcut(() => {
    if (canEdit) onSave()
  })

  // Live: draft bands against the current totals. Side panel: saved bands.
  const draft = usePeriodSummary(sheet, period, bands)!
  const current = usePeriodSummary(sheet, period, saved)!
  const histogram = useMemo(() => histogramOf(draft.rows, bands), [draft.rows, bands])

  const setNum = (i: number, key: 'min' | 'max', v: number) =>
    form.setValue(`bands.${i}.${key}`, v, { shouldDirty: true, shouldValidate: true })

  const moveEdge = (edge: TEdge, at: number) => {
    const v = Math.max(1, Math.min(100, at))
    if (edge.lower != null) setNum(edge.lower, 'max', v - 1)
    if (edge.upper != null) setNum(edge.upper, 'min', v)
  }

  const [closeOpen, setCloseOpen] = useState(false)
  const close = useClosePeriod(courseId)

  return (
    <>
      <ThresholdsHeader course={sheet.course} courses={courses} />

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
            <BandIssueAlert
              issues={issues}
              rows={draft.rows}
              fix={fixFor(issues[0], bands)}
              canEdit={canEdit}
              onFix={(fix) => setNum(fix.index, fix.key, fix.value)}
            />
          )}

          <BandsTable
            form={form}
            fields={fields}
            bands={bands}
            issues={issues}
            month={period.month}
            canEdit={canEdit}
            countFor={(b) => countInBand(draft.rows, b)}
            append={append}
            remove={remove}
          />

          {canEdit ? (
            <BandsFormFooter
              problemCount={problemCount}
              pending={saveBands.isPending}
              dirty={form.formState.isDirty}
              saved={saveBands.isSuccess}
              onDiscard={() => form.reset()}
            />
          ) : (
            <div className="h-4" />
          )}
        </form>

        <MonthPanel
          period={period}
          gradedCount={draft.graded.size}
          lessonCount={draft.lessons.length}
          studentCount={sheet.students.length}
          missingStudents={current.missingStudents}
          counts={current.counts}
          canClose={canClose}
          onClose={() => setCloseOpen(true)}
        />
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
          onOpenSheet={() => navigate(courseSheetPath(courseId))}
          onConfirm={() => close.mutate(period.id, { onSuccess: () => setCloseOpen(false) })}
        />
      )}
    </>
  )
}
