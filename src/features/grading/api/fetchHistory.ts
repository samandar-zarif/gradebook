import { supabase, unwrap } from '@/shared/api'
import type { THistoryEntry } from '../types'

/** One cell's history, newest first, with each editor's name and current role (grade_history: view_audit_log). */
export async function fetchHistory(lessonId: string, memberId: string): Promise<THistoryEntry[]> {
  const rows = unwrap(
    await supabase
      .from('grade_history')
      .select('id, old_score, new_score, changed_by, changed_at, reason')
      .eq('lesson_id', lessonId)
      .eq('member_id', memberId)
      .order('changed_at', { ascending: false })
      .order('id', { ascending: false }),
  )
  const editorIds = [...new Set(rows.map((r) => r.changed_by).filter((id): id is string => !!id))]
  const editors = editorIds.length
    ? unwrap(await supabase.from('school_members').select('id, first_name, last_name, roles(name)').in('id', editorIds))
    : []
  const nameOf = new Map(editors.map((e) => [e.id, `${e.first_name} ${e.last_name}`]))
  const roleOf = new Map(editors.map((e) => [e.id, e.roles?.name ?? null]))
  return rows.map((r) => ({
    id: r.id,
    from: r.old_score,
    to: r.new_score,
    // null changed_by: written without a membership (a seed script); a hidden name: not visible to the viewer
    by: r.changed_by ? (nameOf.get(r.changed_by) ?? 'Staff member') : 'System',
    // Their role now, not at the time of the change
    role: r.changed_by ? (roleOf.get(r.changed_by) ?? null) : null,
    at: r.changed_at,
    reason: r.reason,
  }))
}
