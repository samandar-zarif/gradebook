import { AppError } from '../appError'
import type { TGradeChange, TSheetData } from '@/shared/types'
import { gradeKey } from '@/shared/utils'
import { db, sleep } from './db'

/** Share of grade saves that fail, so optimistic rollback is visible in the demo. */
export const SAVE_FAILURE_RATE = 0.08

// select courses, periods, lessons, enrollments, grades for one course
export async function fetchSheet(courseId: string): Promise<TSheetData> {
  await sleep(250, 450)
  const c = db[courseId]
  if (!c) throw new AppError('notFound')
  return {
    course: { ...c.course },
    periods: c.periods.map((p) => ({ ...p })),
    lessons: c.lessons,
    students: c.students,
    grades: new Map(c.grades),
  }
}

// rpc('save_grades', { changes }) — one round trip for any number of cells
export async function saveGrades(courseId: string, changes: TGradeChange[]): Promise<void> {
  await sleep(450, 900)
  const c = db[courseId]
  for (const ch of changes) {
    const lesson = c.lessons.find((l) => l.id === ch.lessonId)
    const period = c.periods.find((p) => p.id === lesson?.periodId)
    if (period?.status !== 'open') throw new AppError('conflict')
  }
  if (Math.random() < SAVE_FAILURE_RATE) throw new AppError('network')
  for (const ch of changes) c.grades.set(gradeKey(ch.studentId, ch.lessonId), ch.value)
  c.course.lastEdit = 'You · just now'
}

// rpc('close_month', { period_id })
export async function closePeriod(courseId: string, periodId: string): Promise<void> {
  await sleep(700, 1100)
  const p = db[courseId].periods.find((x) => x.id === periodId)
  if (!p || p.status !== 'open') throw new AppError('conflict')
  p.status = 'closed'
  p.closedAt = new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
  p.closedBy = 'Dilnoza Karimova'
}
