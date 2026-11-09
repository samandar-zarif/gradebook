import { supabase, unwrap } from '@/shared/api'
import type { TBandKind, TLesson, TPeriod, TSheetData, TStoredOutcome, TStudent, TThresholdBand } from '@/shared/types'
import { courseColor, gradeKey, initials } from '@/shared/utils'

// PostgREST returns at most this many rows per request (config.toml [api] max_rows)
const PAGE = 1000

const monthName = (iso: string, style: 'short' | 'long') => new Date(`${iso}T00:00:00`).toLocaleString('en-US', { month: style })
const firstOfMonth = (iso: string) => `${iso.slice(0, 7)}-01`
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleString('en-US', { month: 'short', day: 'numeric' })
const closedLabel = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })

const monthId = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}-01`

/** Every month the course spans, first day of each: 2026-09-01, 2026-10-01, … */
function monthsBetween(startsOn: string, endsOn: string) {
  const out: string[] = []
  let [year, month] = startsOn.split('-').map(Number)
  const last = firstOfMonth(endsOn)
  for (;;) {
    out.push(monthId(year, month))
    if (out.at(-1)! >= last) return out
    if (++month > 12) [year, month] = [year + 1, 1]
  }
}

/** A course's grades can exceed one page (300 students × 40 lessons), so read them all in pages. */
async function fetchGrades(courseId: string) {
  const rows: { lesson_id: string; member_id: string; score: number; updated_by: string | null }[] = []
  for (let from = 0; ; from += PAGE) {
    const page = unwrap(
      await supabase
        .from('grades')
        .select('lesson_id, member_id, score, updated_by')
        .eq('course_id', courseId)
        .order('lesson_id')
        .order('member_id')
        .range(from, from + PAGE - 1),
    )
    rows.push(...page)
    if (page.length < PAGE) return rows
  }
}

type TClosedRow = { month: string; closed_at: string; closed_by: string | null }

/** Each month of the course: closed (with when and by whom), not started (after this month) or open. */
function buildPeriods(courseId: string, startsOn: string, endsOn: string, closed: TClosedRow[], closerName: Map<string, string>): TPeriod[] {
  const now = new Date()
  const thisMonth = monthId(now.getFullYear(), now.getMonth() + 1)
  const closedByMonth = new Map(closed.map((m) => [m.month, m]))
  return monthsBetween(startsOn, endsOn).map((id) => {
    const done = closedByMonth.get(id)
    return {
      id,
      courseId,
      month: monthName(id, 'short'),
      label: monthName(id, 'long'),
      status: done ? 'closed' : id > thisMonth ? 'not_started' : 'open',
      closedAt: done ? closedLabel(done.closed_at) : undefined,
      closedBy: done?.closed_by ? closerName.get(done.closed_by) : undefined,
    }
  })
}

type TOutcomeRow = { month: string; member_id: string; total: number | null; min_score: number | null }
type TBandRow = { month: string; min_score: number; max_score: number; kind: string; label: string }

/** month → student → what close_month stored, with the band from that month's own copy */
function buildOutcomes(outcomeRows: TOutcomeRow[], bandRows: TBandRow[]) {
  const bandOf = new Map(
    bandRows.map((b) => [
      `${b.month}:${b.min_score}`,
      { kind: b.kind as TBandKind, min: b.min_score, max: b.max_score, label: b.label } satisfies TThresholdBand,
    ]),
  )
  const outcomes = new Map<string, Map<string, TStoredOutcome>>()
  for (const o of outcomeRows) {
    if (!outcomes.has(o.month)) outcomes.set(o.month, new Map())
    outcomes.get(o.month)!.set(o.member_id, {
      total: o.total == null ? null : Number(o.total),
      band: o.min_score == null ? undefined : bandOf.get(`${o.month}:${o.min_score}`),
    })
  }
  return outcomes
}

/** One course's sheet: lessons, active students, grades, months and the outcomes stored at close. */
export async function fetchSheet(courseId: string): Promise<TSheetData> {
  const [course, lessonRows, memberRows, gradeRows, closedRows, outcomeRows, bandRows] = await Promise.all([
    supabase.from('courses').select('id, tenant_id, name, starts_on, ends_on').eq('id', courseId).single(),
    supabase.from('lessons').select('id, lesson_date, topic, weight').eq('course_id', courseId).order('lesson_date').order('created_at'),
    supabase
      .from('course_members')
      .select('member_id, school_members(first_name, last_name, removed_at, roles(kind))')
      .eq('course_id', courseId)
      .is('removed_at', null),
    fetchGrades(courseId),
    supabase.from('closed_months').select('month, closed_at, closed_by').eq('course_id', courseId),
    supabase.from('month_outcomes').select('month, member_id, total, min_score').eq('course_id', courseId),
    supabase.from('closed_month_bands').select('month, min_score, max_score, kind, label').eq('course_id', courseId),
  ])
  const c = unwrap(course)
  const closed = unwrap(closedRows)

  // Who closed each month: closed_by is an account; the school's head is visible to every member
  const closerIds = [...new Set(closed.map((m) => m.closed_by).filter((id): id is string => !!id))]
  const closers = closerIds.length
    ? unwrap(await supabase.from('school_members').select('user_id, first_name, last_name').eq('tenant_id', c.tenant_id).in('user_id', closerIds))
    : []
  const closerName = new Map(closers.flatMap((m) => (m.user_id ? [[m.user_id, `${m.first_name} ${m.last_name}`] as const] : [])))

  // Active students only: the same rule save_grades and close_month use
  const students: TStudent[] = unwrap(memberRows)
    .filter((r) => r.school_members && !r.school_members.removed_at && r.school_members.roles?.kind === 'student')
    .map((r) => {
      const name = `${r.school_members!.first_name} ${r.school_members!.last_name}`
      return { id: r.member_id, name, initials: initials(name) }
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  const periods = buildPeriods(courseId, c.starts_on, c.ends_on, closed, closerName)

  const lessons: TLesson[] = unwrap(lessonRows).map((l, i) => ({
    id: l.id,
    courseId,
    periodId: firstOfMonth(l.lesson_date),
    number: i + 1,
    title: l.topic ?? '',
    date: dayLabel(l.lesson_date),
    weight: Number(l.weight),
  }))

  const outcomes = buildOutcomes(unwrap(outcomeRows), unwrap(bandRows))

  return {
    course: {
      id: c.id,
      name: c.name,
      color: courseColor(c.id),
      lessonCount: lessons.length,
      studentCount: students.length,
      team: [],
      avg: null,
      lastEdit: '',
    },
    periods,
    lessons,
    students,
    grades: new Map(gradeRows.map((g) => [gradeKey(g.member_id, g.lesson_id), g.score])),
    authors: new Map(gradeRows.map((g) => [gradeKey(g.member_id, g.lesson_id), g.updated_by])),
    outcomes,
  }
}
