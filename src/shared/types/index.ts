// Shapes mirror the planned Supabase tables (see .claude/CONTEXT.md → Data model).
// Once supabase-js replaces the mock in src/shared/api/mock, these become Tables<'x'> aliases.

export type TRoleKey = 'admin' | 'head' | 'ta' | 'student'

export type TCourse = {
  id: string
  name: string
  color: string
  lessonCount: number
  studentCount: number
  team: string[]
  avg: number
  lastEdit: string
  /** The open period, or the latest closed one when none is open. */
  currentPeriod?: { month: string; label: string; status: TPeriodStatus }
}

export type TPeriodStatus = 'open' | 'closed' | 'not_started'

export type TPeriod = {
  id: string
  courseId: string
  month: 'Sep' | 'Oct' | 'Nov'
  label: string
  status: TPeriodStatus
  closedAt?: string
  closedBy?: string
}

export type TLesson = {
  id: string
  courseId: string
  periodId: string
  number: number
  title: string
  date: string
  weight: number
}

export type TStudent = {
  id: string
  name: string
  initials: string
}

/** `${studentId}:${lessonId}` → score (0–100) or null when not graded. */
export type TGradeMap = Map<string, number | null>

export type TSheetData = {
  course: TCourse
  periods: TPeriod[]
  lessons: TLesson[]
  students: TStudent[]
  grades: TGradeMap
}

export type TGradeChange = {
  studentId: string
  lessonId: string
  value: number | null
}

export type TBandKind = 'gift' | 'none' | 'warning' | 'penalty'

export type TThresholdBand = {
  kind: TBandKind
  min: number
  max: number
  label: string
}

export type TAction =
  | 'view_sheet'
  | 'edit_grades'
  | 'correct_closed_grades'
  | 'invite_students'
  | 'edit_students'
  | 'remove_students'
  | 'edit_thresholds'
  | 'close_month'
  | 'manage_lessons'
  | 'view_audit_log'
  | 'manage_roles'

export type TScope = 'none' | 'own' | 'assigned_courses' | 'tenant'

export type TTenantRole = {
  id: 'head' | 'ta' | 'student'
  name: string
  members: number
}

/** role → action → scope */
export type TPermissionMatrix = Record<TTenantRole['id'], Record<TAction, TScope>>

/** action → the scopes that make sense for it (action_scopes) */
export type TActionScopes = Record<TAction, TScope[]>
