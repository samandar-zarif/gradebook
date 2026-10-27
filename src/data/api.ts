// Mock backend. Every function here stands in for a supabase-js call or RPC
// (named in the comment above it). Data lives in memory and resets on reload.
import { CEILINGS, DEFAULT_MATRIX, seedCourses, TENANT_ROLES } from './seed'
import { gradeKey, weightedTotal } from './scoring'
import type { Course, GradeChange, PermissionMatrix, SheetData, ThresholdBand } from './types'

const db = seedCourses()
let matrix: PermissionMatrix = structuredClone(DEFAULT_MATRIX)

const sleep = (min: number, max = min) => new Promise((r) => setTimeout(r, min + Math.random() * (max - min)))

/** Share of grade saves that fail, so optimistic rollback is visible in the demo. */
export const SAVE_FAILURE_RATE = 0.08

export class ApiError extends Error {}

function octTotals(courseId: string) {
  const c = db[courseId]
  const oct = c.periods.find((p) => p.month === 'Oct')!
  const lessons = c.lessons.filter((l) => l.periodId === oct.id)
  return c.students.map((s) => weightedTotal(s.id, lessons, c.grades))
}

// select * from courses (RLS narrows TAs to course_staff rows)
export async function fetchCourses(assignedOnly?: string[]): Promise<Course[]> {
  await sleep(150, 300)
  return Object.values(db)
    .filter((c) => !assignedOnly || assignedOnly.includes(c.course.id))
    .map((c) => {
      const totals = octTotals(c.course.id).filter((t): t is number => t != null)
      const avg = totals.length ? Math.round((totals.reduce((a, b) => a + b, 0) / totals.length) * 10) / 10 : 0
      const p = c.periods.find((x) => x.status === 'open') ?? c.periods.filter((x) => x.status === 'closed').at(-1)!
      return { ...c.course, avg, currentPeriod: { month: p.month, label: p.label, status: p.status } }
    })
}

// select courses, periods, lessons, enrollments, grades for one course
export async function fetchSheet(courseId: string): Promise<SheetData> {
  await sleep(250, 450)
  const c = db[courseId]
  if (!c) throw new ApiError('Course not found')
  return {
    course: { ...c.course },
    periods: c.periods.map((p) => ({ ...p })),
    lessons: c.lessons,
    students: c.students,
    grades: new Map(c.grades),
  }
}

// rpc('save_grades', { changes }) — one round trip for any number of cells
export async function saveGrades(courseId: string, changes: GradeChange[]): Promise<void> {
  await sleep(450, 900)
  const c = db[courseId]
  for (const ch of changes) {
    const lesson = c.lessons.find((l) => l.id === ch.lessonId)
    const period = c.periods.find((p) => p.id === lesson?.periodId)
    if (period?.status !== 'open') throw new ApiError('Period is closed')
  }
  if (Math.random() < SAVE_FAILURE_RATE) throw new ApiError('Connection timed out.')
  for (const ch of changes) c.grades.set(gradeKey(ch.studentId, ch.lessonId), ch.value)
  c.course.lastEdit = 'You · just now'
}

// rpc('close_month', { period_id })
export async function closePeriod(courseId: string, periodId: string): Promise<void> {
  await sleep(700, 1100)
  const p = db[courseId].periods.find((x) => x.id === periodId)
  if (!p || p.status !== 'open') throw new ApiError('Period is not open')
  p.status = 'closed'
  p.closedAt = new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
  p.closedBy = 'Dilnoza Karimova'
}

// select * from threshold_rules where course_id = …
export async function fetchBands(courseId: string): Promise<ThresholdBand[]> {
  await sleep(150, 250)
  return db[courseId].bands.map((b) => ({ ...b }))
}

// rpc('replace_threshold_rules', …) — validated again in SQL
export async function saveBands(courseId: string, bands: ThresholdBand[]): Promise<void> {
  await sleep(400, 700)
  db[courseId].bands = bands.map((b) => ({ ...b }))
}

// select from roles, role_permissions, permission_ceilings
export async function fetchPermissions() {
  await sleep(200, 350)
  return { roles: TENANT_ROLES, matrix: structuredClone(matrix), ceilings: CEILINGS }
}

// rpc('set_role_permissions', …) — the DB re-checks every scope against the ceiling
export async function savePermissions(next: PermissionMatrix): Promise<void> {
  await sleep(450, 750)
  matrix = structuredClone(next)
}
