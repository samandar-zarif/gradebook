// The app's view models. The features' api/ folders build them from the database rows
// (Tables<'x'> from @/shared/api), so pages don't depend on table shapes.

export type TRoleKey = 'admin' | 'head' | 'ta' | 'student'

export type TCourse = {
  id: string
  name: string
  color: string
  lessonCount: number
  studentCount: number
  /** Staff initials */
  team: string[]
  /** The current month's average weighted total; null when nothing is graded */
  avg: number | null
  lastEdit: string
  /** The open period, or the latest closed one when none is open. */
  currentPeriod?: { month: string; label: string; status: TPeriodStatus }
}

export type TPeriodStatus = 'open' | 'closed' | 'not_started'

/** One calendar month of a course. id is the month's first day, 2026-10-01. */
export type TPeriod = {
  id: string
  courseId: string
  /** Short name, Oct */
  month: string
  /** Full name, October */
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

/** What close_month stored for one student: their total and band (none when nothing was graded). */
export type TStoredOutcome = { total: number | null; band?: TThresholdBand }

export type TSheetData = {
  course: TCourse
  periods: TPeriod[]
  lessons: TLesson[]
  students: TStudent[]
  grades: TGradeMap
  /** gradeKey → the account that saved the cell's current score (grades.updated_by); own-scope edits */
  authors: Map<string, string | null>
  /** Closed months only: periodId → studentId → the stored outcome */
  outcomes: Map<string, Map<string, TStoredOutcome>>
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

/** A role of the school: the platform's (Head teacher, TA, Student) or the school's own (Senior TA) */
export type TTenantRole = {
  id: number
  kind: 'head' | 'staff' | 'student'
  name: string
  members: number
}

/** role id → action → scope */
export type TPermissionMatrix = Record<number, Record<TAction, TScope>>

/** role id → action → the scopes that mean something for that role on that action (action_scopes) */
export type TActionScopes = Record<number, Record<TAction, TScope[]>>
