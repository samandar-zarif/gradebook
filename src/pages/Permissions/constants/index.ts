import type { TAction, TScope } from '@/shared/types'

export const ACTION_GROUPS: { name: string; rows: { action: TAction; desc: string }[] }[] = [
  {
    name: 'GRADES',
    rows: [
      { action: 'view_sheet', desc: 'See the grading sheet' },
      { action: 'edit_grades', desc: 'Change scores in open months' },
      { action: 'correct_closed_grades', desc: 'Fix a closed month’s grade, with a reason' },
      { action: 'close_month', desc: 'Lock a month and send outcomes' },
    ],
  },
  {
    name: 'STUDENTS',
    rows: [
      { action: 'invite_students', desc: 'Add students and enrol them in courses' },
      { action: 'edit_students', desc: 'Change names and course enrolment' },
      { action: 'remove_students', desc: 'Remove from a course or school, restore' },
    ],
  },
  {
    name: 'COURSE',
    rows: [
      { action: 'manage_lessons', desc: 'Add lessons, dates and weights' },
      { action: 'edit_thresholds', desc: 'Change outcome bands' },
    ],
  },
  {
    name: 'ADMIN',
    rows: [
      { action: 'view_audit_log', desc: 'Read the change history' },
      { action: 'manage_roles', desc: 'Edit this matrix' },
    ],
  },
]

/** Matrix columns: action name, then one column per tenant role. */
export const MATRIX_GRID = 'grid grid-cols-[250px_repeat(3,minmax(170px,1fr))]'

export const SCOPES: { id: TScope; label: string; desc: string; cell: string; swatch: string }[] = [
  { id: 'none', label: 'None', desc: 'Action hidden for this role', cell: 'bg-surface text-zinc-400', swatch: 'bg-surface border border-[#ececef]' },
  { id: 'own', label: 'Own', desc: 'Only records about themselves', cell: 'bg-brand-50 text-brand-500', swatch: 'bg-brand-50' },
  { id: 'assigned_courses', label: 'Assigned courses', desc: 'Courses they are staffed on', cell: 'bg-brand-200 text-brand-700', swatch: 'bg-brand-200' },
  { id: 'tenant', label: 'Tenant', desc: 'Every course in the academy', cell: 'bg-brand-300 text-brand-800', swatch: 'bg-brand-300' },
]
/** What "Own" links to on each action that offers it (mirrors the database's owner per action) */
export const OWN_MEANING: Partial<Record<TAction, string>> = {
  view_sheet: 'Only their own grades',
  edit_grades: 'Empty cells and scores they entered',
  correct_closed_grades: 'Scores they entered',
  view_audit_log: 'Changes about them or made by them',
}

export const RANK: Record<TScope, number> = { none: 0, own: 1, assigned_courses: 2, tenant: 3 }
