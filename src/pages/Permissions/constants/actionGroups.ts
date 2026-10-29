import type { TAction } from '@/shared/types'

export const ACTION_GROUPS: { name: string; rows: { action: TAction; desc: string }[] }[] = [
  {
    name: 'GRADES',
    rows: [
      { action: 'view_sheet', desc: 'See the grading sheet' },
      { action: 'edit_grades', desc: 'Change scores in open periods' },
      { action: 'close_month', desc: 'Lock a period and send outcomes' },
    ],
  },
  {
    name: 'COURSE',
    rows: [
      { action: 'manage_students', desc: 'Enroll, move and remove students' },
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
