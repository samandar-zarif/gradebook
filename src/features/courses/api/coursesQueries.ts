import { queryOptions } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'
import type { TCourse } from '@/shared/types'
import { courseColor, initials } from '@/shared/utils'
import { timeAgo } from '../utils'

const month = (iso: string, style: 'short' | 'long') =>
  new Date(`${iso}T00:00:00`).toLocaleString('en-US', { month: style })

// course_summaries() returns only the courses the caller sees as staff (RLS-equivalent filter)
async function fetchCourses(): Promise<TCourse[]> {
  const rows = unwrap(await supabase.rpc('course_summaries'))
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    color: courseColor(r.id),
    lessonCount: r.lesson_count,
    studentCount: r.student_count,
    team: r.staff.map(initials),
    avg: r.current_month_avg,
    lastEdit: r.last_edit_at ? `${r.last_edit_by ?? 'Someone'} · ${timeAgo(r.last_edit_at)}` : '—',
    currentPeriod: {
      month: month(r.current_month, 'short'),
      label: month(r.current_month, 'long'),
      status: r.current_month_closed ? 'closed' : 'open',
    },
  }))
}

export const coursesQueries = {
  list: () => queryOptions({ queryKey: ['courses'], queryFn: fetchCourses }),
}
