import type {
  Action,
  Course,
  GradeMap,
  Lesson,
  Period,
  PermissionMatrix,
  Scope,
  Student,
  TenantRole,
  ThresholdBand,
} from './types'

// Deterministic PRNG (Park–Miller), same one the design uses, so reloads look identical.
function prng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')

// First 22 names and targets match the design so the top of the sheet looks like the mock.
const DESIGN_NAMES = [
  'Aziz Rahimov', 'Elena Sokolova', 'John Miller', 'Dilshod Tursunov', 'Malika Yusupova',
  'Anna Petrova', 'Timur Aliyev', 'Sarah Chen', 'Nodira Ismoilova', 'Dmitry Volkov',
  'Kamila Nazarova', 'Lucas Moreau', 'Sherzod Qodirov', 'Olga Ivanova', 'Rustam Ergashev',
  'Priya Sharma', 'Gulnora Saidova', 'Maxim Orlov', 'Farrukh Abdullaev', 'Emma Schulz',
  'Javohir Karimov', 'Zarina Mirzaeva',
]
const DESIGN_TARGETS = [87, 94, 72, 91, 58, 81, 45, 96, 77, 63, 88, 74, 52, 90, 69, 83, 41, 79, 92, 66, 85, 71]

const FIRST = [
  'Akmal', 'Bobur', 'Diyora', 'Eldor', 'Feruza', 'Gulbahor', 'Hamid', 'Iroda', 'Jamshid', 'Komil',
  'Laylo', 'Mohira', 'Nilufar', 'Otabek', 'Parvina', 'Rayhona', 'Sardor', 'Shahzoda', 'Ulugbek', 'Vohid',
  'Yulduz', 'Zuhra', 'Alex', 'Maria', 'Daniel', 'Sofia', 'Ivan', 'Lena', 'Omar', 'Nina',
]
const LAST = [
  'Azimov', 'Bakirova', 'Davletov', 'Ermatova', 'Fayzullaev', 'Ganieva', 'Hasanov', 'Ibragimova',
  'Jurayev', 'Kholmatova', 'Latipov', 'Mahmudova', 'Normatov', 'Obidova', 'Pulatov', 'Rashidova',
  'Salimov', 'Tojiboyeva', 'Usmonov', 'Valieva', 'Kowalski', 'Novak', 'Fischer', 'Garcia',
]

const COHORT7_TITLES = [
  'HTML document structure', 'Semantic HTML', 'Links and navigation', 'First web page project',
  'CSS selectors basics', 'Colors and units', 'The cascade', 'Personal profile page',
  'Display and flow', 'Margins and padding', 'Borders and backgrounds', 'Landing page project',
  'Typography', 'Selectors and specificity', 'Positioning', 'Box model project',
  'Flexbox basics', 'Flexbox alignment', 'Navigation bars', 'Flexbox project',
  'Responsive units', 'Media queries', 'Responsive images', 'Flexbox layouts',
  'CSS Grid basics', 'CSS Grid areas', 'Forms and validation', 'Accessibility audit',
  'JavaScript basics', 'Variables and types', 'Functions', 'DOM project',
  'Arrays', 'Objects', 'Events', 'To-do app project',
  'Fetch API', 'Async and await', 'Modules', 'Final project',
]

const COHORT7_DATES = [
  'Aug 25', 'Aug 27', 'Aug 29', 'Sep 1', 'Sep 3', 'Sep 5', 'Sep 8', 'Sep 10',
  'Sep 12', 'Sep 15', 'Sep 17', 'Sep 19', 'Sep 22', 'Sep 24', 'Sep 26', 'Sep 29',
  'Oct 1', 'Oct 2', 'Oct 6', 'Oct 7', 'Oct 9', 'Oct 13', 'Oct 14', 'Oct 16',
  'Oct 20', 'Oct 21', 'Oct 23', 'Oct 27',
  'Nov 3', 'Nov 4', 'Nov 6', 'Nov 10', 'Nov 11', 'Nov 13', 'Nov 17', 'Nov 18',
  'Nov 20', 'Nov 24', 'Nov 25', 'Nov 27',
]

type CourseSpec = {
  id: string
  name: string
  color: string
  students: number
  /** lessons per period: [Sep, Oct, Nov] */
  split: [number, number, number]
  team: string[]
  lastEdit: string
  seed: number
}

const COURSE_SPECS: CourseSpec[] = [
  { id: 'c7', name: 'Frontend Bootcamp · Cohort 7', color: '#5b3df5', students: 312, split: [16, 12, 12], team: ['DK', 'JT', 'MY'], lastEdit: 'Madina · 2 min ago', seed: 7 },
  { id: 'py3', name: 'Python Basics · Cohort 3', color: '#9d8cf8', students: 48, split: [8, 8, 8], team: ['DK', 'MY', 'BR'], lastEdit: 'Bekzod · 1 h ago', seed: 13 },
  { id: 'ui', name: 'UI Design Sprint', color: '#cfc6fc', students: 25, split: [4, 4, 4], team: ['DK'], lastEdit: 'Dilnoza · Yesterday', seed: 21 },
]

/** The lesson a demo "today" has not reached yet: it exists, but has no grades. */
const UNGRADED_OCT_TAIL = 1
/** How many students have exactly one missing grade in October (shown as "Missing grades 7"). */
const MISSING_STUDENTS = 7

function buildStudents(spec: CourseSpec, rnd: () => number): Student[] {
  const out: Student[] = []
  const used = new Set<string>()
  for (let i = 0; i < spec.students; i++) {
    let name: string
    if (spec.id === 'c7' && i < DESIGN_NAMES.length) name = DESIGN_NAMES[i]
    else {
      do {
        name = `${FIRST[Math.floor(rnd() * FIRST.length)]} ${LAST[Math.floor(rnd() * LAST.length)]}`
      } while (used.has(name) && used.size < FIRST.length * LAST.length)
    }
    used.add(name)
    out.push({ id: `${spec.id}-s${i + 1}`, name, initials: initialsOf(name) })
  }
  return out
}

function buildLessons(spec: CourseSpec, periods: Period[]): Lesson[] {
  const lessons: Lesson[] = []
  let n = 0
  spec.split.forEach((count, p) => {
    for (let k = 0; k < count; k++) {
      n++
      const isC7 = spec.id === 'c7'
      lessons.push({
        id: `${spec.id}-l${n}`,
        courseId: spec.id,
        periodId: periods[p].id,
        number: n,
        title: isC7 ? COHORT7_TITLES[n - 1] : `Lesson ${n}`,
        date: isC7 ? COHORT7_DATES[n - 1] : `${periods[p].month} ${2 + k * 3}`,
        weight: n % 4 === 0 ? 2 : 1,
      })
    }
  })
  return lessons
}

function buildPeriods(courseId: string): Period[] {
  return [
    { id: `${courseId}-sep`, courseId, month: 'Sep', label: 'September', status: 'closed', closedAt: 'Oct 1, 18:04', closedBy: 'Dilnoza Karimova' },
    { id: `${courseId}-oct`, courseId, month: 'Oct', label: 'October', status: 'open' },
    { id: `${courseId}-nov`, courseId, month: 'Nov', label: 'November', status: 'not_started' },
  ]
}

function gaussian(rnd: () => number) {
  // Box–Muller
  const u = Math.max(rnd(), 1e-9)
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd())
}

function buildGrades(spec: CourseSpec, students: Student[], lessons: Lesson[], periods: Period[], rnd: () => number): GradeMap {
  const grades: GradeMap = new Map()
  const [sep, oct] = periods
  const octLessons = lessons.filter((l) => l.periodId === oct.id)
  const gradedOct = octLessons.slice(0, octLessons.length - UNGRADED_OCT_TAIL)

  const missing = new Set<number>()
  while (missing.size < Math.min(MISSING_STUDENTS, students.length)) missing.add(Math.floor(rnd() * students.length))

  students.forEach((s, i) => {
    const target =
      spec.id === 'c7' && i < DESIGN_TARGETS.length ? DESIGN_TARGETS[i] : clamp(Math.round(78 + gaussian(rnd) * 12), 25, 100)
    const sepTarget = clamp(target + Math.round((rnd() - 0.5) * 12), 25, 100)
    const missIdx = missing.has(i) ? Math.floor(rnd() * gradedOct.length) : -1

    for (const l of lessons) {
      const key = `${s.id}:${l.id}`
      if (l.periodId === sep.id) {
        grades.set(key, clamp(Math.round(sepTarget + (rnd() - 0.5) * 18), 20, 100))
      } else if (l.periodId === oct.id) {
        const gi = gradedOct.indexOf(l)
        grades.set(key, gi === -1 || gi === missIdx ? null : clamp(Math.round(target + (rnd() - 0.5) * 18), 20, 100))
      } else {
        grades.set(key, null)
      }
    }
  })

  // Aziz's recent October scores, as shown in the student view design.
  if (spec.id === 'c7') {
    const aziz = students[0].id
    const fixed: Record<number, number> = { 22: 86, 23: 91, 24: 84, 26: 88, 27: 90 }
    for (const [num, v] of Object.entries(fixed)) grades.set(`${aziz}:c7-l${num}`, v)
  }
  return grades
}

export type CourseDb = {
  course: Course
  periods: Period[]
  lessons: Lesson[]
  students: Student[]
  grades: GradeMap
  bands: ThresholdBand[]
}

export const DEFAULT_BANDS: ThresholdBand[] = [
  { kind: 'gift', min: 90, max: 100, label: 'Course merch + 1:1 mentoring session' },
  { kind: 'none', min: 70, max: 89, label: '' },
  { kind: 'warning', min: 50, max: 69, label: 'Warning' },
  { kind: 'penalty', min: 0, max: 49, label: 'Retake week' },
]

export function seedCourses(): Record<string, CourseDb> {
  const db: Record<string, CourseDb> = {}
  for (const spec of COURSE_SPECS) {
    const rnd = prng(spec.seed)
    const periods = buildPeriods(spec.id)
    const lessons = buildLessons(spec, periods)
    const students = buildStudents(spec, rnd)
    const grades = buildGrades(spec, students, lessons, periods, rnd)
    db[spec.id] = {
      course: {
        id: spec.id,
        name: spec.name,
        color: spec.color,
        lessonCount: lessons.length,
        studentCount: students.length,
        team: spec.team,
        avg: 0, // filled in by the API from live grades
        lastEdit: spec.lastEdit,
      },
      periods,
      lessons,
      students,
      grades,
      bands: DEFAULT_BANDS.map((b) => ({ ...b })),
    }
  }
  return db
}

/** Courses a TA is staffed on (course_staff). Jasur is on Cohort 7 only. */
export const TA_ASSIGNED_COURSES = ['c7']

export const TENANT_ROLES: TenantRole[] = [
  { id: 'head', name: 'Head teacher', members: 1 },
  { id: 'ta', name: 'TA', members: 3 },
  { id: 'student', name: 'Student', members: 385 },
]

const row = (
  view_sheet: Scope, edit_grades: Scope, close_month: Scope, manage_students: Scope,
  manage_lessons: Scope, edit_thresholds: Scope, view_audit_log: Scope, manage_roles: Scope,
): Record<Action, Scope> => ({
  view_sheet, edit_grades, close_month, manage_students, manage_lessons, edit_thresholds, view_audit_log, manage_roles,
})

// Default matrix: deliberately easy to change (CONTEXT: "seed a default that is easy to change").
export const DEFAULT_MATRIX: PermissionMatrix = {
  head: row('tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant'),
  ta: row('assigned_courses', 'assigned_courses', 'none', 'none', 'assigned_courses', 'none', 'none', 'none'),
  student: row('own', 'none', 'none', 'none', 'none', 'none', 'none', 'none'),
}

// Ceiling set by the platform admin. NOTE: the design locks cells per role (e.g. Student ×
// edit_grades), so this mock keys the ceiling by role + action, unlike CONTEXT's
// `permission_ceilings(action, max_scope)`. Decide before Phase 6.
export const CEILINGS: PermissionMatrix = {
  head: row('tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant', 'tenant'),
  ta: row('assigned_courses', 'assigned_courses', 'assigned_courses', 'assigned_courses', 'assigned_courses', 'assigned_courses', 'assigned_courses', 'none'),
  student: row('tenant', 'none', 'own', 'own', 'own', 'own', 'own', 'none'),
}
