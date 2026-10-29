import type { TCourse } from '@/shared/types'
import { weightedTotal } from '@/shared/utils'
import { db, sleep } from './db'

function octTotals(courseId: string) {
  const c = db[courseId]
  const oct = c.periods.find((p) => p.month === 'Oct')!
  const lessons = c.lessons.filter((l) => l.periodId === oct.id)
  return c.students.map((s) => weightedTotal(s.id, lessons, c.grades))
}

// select * from courses (RLS narrows TAs to course_staff rows)
export async function fetchCourses(assignedOnly?: string[]): Promise<TCourse[]> {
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
