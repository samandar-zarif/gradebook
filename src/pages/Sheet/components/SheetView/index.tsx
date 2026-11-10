import { useCallback, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useCourses } from '@/features/courses'
import { CloseMonthDialog, useClosePeriod, usePeriodSummary } from '@/features/grading'
import { useCan, useScope } from '@/features/permissions'
import { useAuth } from '@/shared/auth'
import type { TLesson, TPeriod } from '@/shared/types'
import { useGradeSaving, useSheetFilters, useSlashFocus } from '../../hooks'
import { exportCsv, isOwnCell } from '../../utils'
import { CellActions } from '../CellActions'
import { ClosedBanner } from '../ClosedBanner'
import { GradeGrid, type TActiveCell, type TCellMode, type TGradeGridHandle, type TSelectionStats } from '../GradeGrid'
import { SaveFailureToast } from '../SaveFailureToast'
import { SheetHeader } from '../SheetHeader'
import { SheetStatusBar } from '../SheetStatusBar'
import { SheetToolbar } from '../SheetToolbar'
import type { TSheetViewProps } from './types'

export function SheetView({ sheet, bands }: TSheetViewProps) {
  const [params, setParams] = useSearchParams()
  const courseId = sheet.course.id
  const { data: courses = [] } = useCourses()

  const defaultPeriod = sheet.periods.find((p) => p.status === 'open') ?? sheet.periods.filter((p) => p.status === 'closed').at(-1)!
  const period = sheet.periods.find((p) => p.month.toLowerCase() === params.get('period')) ?? defaultPeriod
  const isOpen = period.status === 'open'
  const editScope = useScope('edit_grades', courseId)
  const canEdit = editScope !== 'none' && isOpen
  const canClose = useCan('close_month', courseId) && isOpen

  const summary = usePeriodSummary(sheet, period, bands)!

  // Open period: show every lesson so earlier months stay visible as locked context.
  // Closed period: only that month's lessons.
  const lessons = useMemo(() => (isOpen ? sheet.lessons : summary.lessons), [isOpen, sheet.lessons, summary.lessons])
  const periodById = useMemo(() => new Map(sheet.periods.map((p) => [p.id, p])), [sheet.periods])
  const { me } = useAuth()
  // Per column, or per cell when a student is given: with own scope, other people's scores are locked
  const modeOf = useCallback(
    (l: TLesson, studentId?: string): TCellMode => {
      const p = periodById.get(l.periodId) as TPeriod
      if (p.status === 'not_started') return 'future'
      if (p.status === 'closed' || !canEdit) return 'locked'
      if (studentId && editScope === 'own' && !isOwnCell(sheet, me?.userId, studentId, l.id)) return 'locked'
      return 'edit'
    },
    [periodById, canEdit, editScope, sheet, me?.userId],
  )
  const initialCol = Math.max(0, lessons.findIndex((l) => l.periodId === period.id))

  const filters = useSheetFilters(summary.rows)
  const { gridRows } = filters
  const saving = useGradeSaving(sheet, period, canEdit)
  const searchRef = useSlashFocus()

  const [stats, setStats] = useState<TSelectionStats>({ count: 0, filled: 0, sum: 0, avg: null })
  const [activeCell, setActiveCell] = useState<TActiveCell>()
  const gridRef = useRef<TGradeGridHandle>(null)
  const [closeOpen, setCloseOpen] = useState(false)
  const close = useClosePeriod(courseId)

  return (
    <>
      <SheetHeader
        sheet={sheet}
        courses={courses}
        canClose={canClose}
        onExport={() => exportCsv(sheet, summary, period)}
        onCloseMonth={() => setCloseOpen(true)}
      />
      <SheetToolbar
        periods={sheet.periods}
        period={period}
        onPeriod={(p) => setParams(p.id === defaultPeriod.id ? {} : { period: p.month.toLowerCase() })}
        searchRef={searchRef}
        search={filters.search}
        onSearch={filters.setSearch}
        studentCount={sheet.students.length}
        outcomes={filters.outcomes}
        onOutcomes={filters.setOutcomes}
        isOpen={isOpen}
        missingOnly={filters.missingOnly}
        missingCount={summary.missingStudents}
        onToggleMissing={() => filters.setMissingOnly((m) => !m)}
        canEdit={canEdit}
        onPaste={(text) => gridRef.current?.pasteText(text)}
      />
      {period.status === 'closed' && <ClosedBanner period={period} />}

      <GradeGrid
        key={period.id}
        ref={gridRef}
        rows={gridRows}
        lessons={lessons}
        grades={sheet.grades}
        colWidth={isOpen ? 50 : 66}
        modeOf={modeOf}
        gradedLessons={summary.graded}
        saving={saving.saving}
        failed={saving.failed}
        totalSub={isOpen ? 'weighted' : 'final'}
        outcomeSub={isOpen ? 'projected' : 'issued'}
        initialCol={initialCol}
        onCommit={saving.commit}
        onUndo={saving.undo}
        onStats={setStats}
        onActive={setActiveCell}
      />
      {gridRows.length === 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 text-center text-zinc-500">No students match these filters.</div>
      )}

      <SheetStatusBar
        isOpen={isOpen}
        savingCount={saving.saving.size}
        failedCount={saving.failed.size}
        shownRows={gridRows.length}
        totalRows={summary.rows.length}
        stats={stats}
        actions={activeCell && <CellActions sheet={sheet} cell={activeCell} />}
      />

      {saving.failure && (
        <SaveFailureToast failure={saving.failure} onRetry={() => saving.retry(saving.failure!)} onDismiss={saving.dismissFailure} />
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
            filters.setMissingOnly(true)
          }}
          onConfirm={() => close.mutate(period.id, { onSuccess: () => setCloseOpen(false) })}
        />
      )}
    </>
  )
}
