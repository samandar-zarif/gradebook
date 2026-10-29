import { BAND_META } from '@/features/grading'
import type { Period, SheetData } from '@/shared/types'
import { gradeKey } from '@/shared/utils'
import type { PeriodSummary } from '../types'

export function exportCsv(sheet: SheetData, summary: PeriodSummary, period: Period) {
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
