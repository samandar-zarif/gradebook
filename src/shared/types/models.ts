// Shapes mirror the planned Supabase tables (see .claude/CONTEXT.md → Data model).
// Once supabase-js replaces the mock in src/shared/api/mock, these become Tables<'x'> aliases.

export type RoleKey = 'admin' | 'head' | 'ta' | 'student'

export type Course = {
  id: string
  name: string
  color: string
  lessonCount: number
  studentCount: number
  team: string[]
  avg: number
  lastEdit: string
  /** The open period, or the latest closed one when none is open. */
  currentPeriod?: { month: string; label: string; status: PeriodStatus }
}

export type PeriodStatus = 'open' | 'closed' | 'not_started'

export type Period = {
  id: string
  courseId: string
  month: 'Sep' | 'Oct' | 'Nov'
  label: string
  status: PeriodStatus
  closedAt?: string
  closedBy?: string
}

export type Lesson = {
  id: string
  courseId: string
  periodId: string
  number: number
  title: string
  date: string
  weight: number
}

export type Student = {
  id: string
  name: string
  initials: string
}

/** `${studentId}:${lessonId}` → score (0–100) or null when not graded. */
export type GradeMap = Map<string, number | null>

export type SheetData = {
  course: Course
  periods: Period[]
  lessons: Lesson[]
  students: Student[]
  grades: GradeMap
}

export type GradeChange = {
  studentId: string
  lessonId: string
  value: number | null
}

export type BandKind = 'gift' | 'none' | 'warning' | 'penalty'

export type ThresholdBand = {
  kind: BandKind
  min: number
  max: number
  label: string
}

export type Action =
  | 'view_sheet'
  | 'edit_grades'
  | 'close_month'
  | 'manage_students'
  | 'manage_lessons'
  | 'edit_thresholds'
  | 'view_audit_log'
  | 'manage_roles'

export type Scope = 'none' | 'own' | 'assigned_courses' | 'tenant'

export type TenantRole = {
  id: 'head' | 'ta' | 'student'
  name: string
  members: number
}

/** role → action → scope */
export type PermissionMatrix = Record<TenantRole['id'], Record<Action, Scope>>
