// Demo seed: the data behind the 4-window demo (platform admin, head, TA, student).
//
// Run on a fresh database:  npx supabase db reset && npm run seed:demo
//
// Everything a user can do goes through the same RPCs the app calls, signed in as that user, so
// the demo's data passed the same rules as real data: the head applies and the platform admin
// approves (approve_application), the head creates courses (create_course) and sets the bands
// (replace_threshold_rules), the TA grades (save_grades), the head closes months (close_month)
// and corrects a closed grade (correct_grade).
// The secret key is used only where no user-facing path exists yet: creating the accounts,
// making the platform admin, and adding school and course members (the invite flow comes with
// People). It never leaves this script.
//
// Keys: API_URL, PUBLISHABLE_KEY and SECRET_KEY, named as `supabase status -o env` prints them.
// Locally they are read from there; for the hosted project, export them and DEMO_PASSWORD.
import { execSync } from 'node:child_process'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// --- Keys and password ----------------------------------------------------------------------

function localEnv(): Record<string, string> {
  const out = execSync('npx supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  return Object.fromEntries(
    out
      .split('\n')
      .map((line) => line.match(/^(\w+)="?(.*?)"?$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => [m[1], m[2]]),
  )
}

const env = process.env.API_URL ? (process.env as Record<string, string>) : localEnv()
const URL_ = env.API_URL
const IS_LOCAL = /127\.0\.0\.1|localhost/.test(URL_)
// A known password is fine on a local stack; a hosted project must be given its own
const PASSWORD = env.DEMO_PASSWORD ?? (IS_LOCAL ? 'demo-pass-2026' : undefined)
if (!URL_ || !env.PUBLISHABLE_KEY || !env.SECRET_KEY || !PASSWORD) {
  throw new Error('Missing API_URL, PUBLISHABLE_KEY, SECRET_KEY or (hosted only) DEMO_PASSWORD')
}

const NO_SESSION = { auth: { persistSession: false, autoRefreshToken: false } }
const service = createClient(URL_, env.SECRET_KEY, NO_SESSION)

// --- Helpers --------------------------------------------------------------------------------

type TResult<T> = { data: T; error: { message: string } | null }

/** Returns the data, or stops the seed with the step that failed. */
function must<T>(step: string, { data, error }: TResult<T>): T {
  if (error) throw new Error(`${step}: ${error.message}`)
  return data
}

/** A client signed in as one of the demo accounts, the way the app's users are. */
async function signIn(email: string): Promise<SupabaseClient> {
  const client = createClient(URL_, env.PUBLISHABLE_KEY, NO_SESSION)
  must(`sign in ${email}`, await client.auth.signInWithPassword({ email, password: PASSWORD! }))
  return client
}

/** Deterministic random numbers: every seed run produces the same sheet. */
function prng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const TODAY = new Date().toISOString().slice(0, 10)

// --- The people -----------------------------------------------------------------------------

type TPerson = { email: string; first: string; last: string; skill?: number }

const ADMIN: TPerson = { email: 'admin@gradebook.test', first: 'Platform', last: 'Admin' }
const HEAD: TPerson = { email: 'head@testschool.test', first: 'Dilnoza', last: 'Karimova' }
const TA: TPerson = { email: 'ta@testschool.test', first: 'Jasur', last: 'Aliyev' }
// Test School's own staff role, wider than the TA: grades, corrects and closes months of JS Basics
const SENIOR: TPerson = { email: 'senior@testschool.test', first: 'Malika', last: 'Sobirova' }
// skill: the student's usual score, so the month's outcomes spread over every band
const STUDENTS: TPerson[] = [
  { email: 'ali@testschool.test', first: 'Ali', last: 'Karimov', skill: 84 },
  { email: 'sara@testschool.test', first: 'Sara', last: 'Nazarova', skill: 93 },
  { email: 'vali@testschool.test', first: 'Vali', last: 'Toshev', skill: 58 },
  { email: 'madina@testschool.test', first: 'Madina', last: 'Yusupova', skill: 88 },
  { email: 'bekzod@testschool.test', first: 'Bekzod', last: 'Rahimov', skill: 71 },
  { email: 'nilufar@testschool.test', first: 'Nilufar', last: 'Saidova', skill: 96 },
  { email: 'sardor@testschool.test', first: 'Sardor', last: 'Ergashev', skill: 45 },
  { email: 'kamola@testschool.test', first: 'Kamola', last: 'Usmonova', skill: 79 },
  { email: 'otabek@testschool.test', first: 'Otabek', last: 'Mirzayev', skill: 66 },
  { email: 'zarina@testschool.test', first: 'Zarina', last: 'Abdullayeva', skill: 90 },
]

// Applies for a second school and waits: the platform admin's window approves it live
const APPLICANT: TPerson = { email: 'nodira@ilmhub.test', first: 'Nodira', last: 'Qosimova' }

const BANDS = [
  { kind: 'gift', min: 90, max: 100, label: 'Course merch + 1:1 mentoring session' },
  { kind: 'none', min: 70, max: 89, label: '' },
  { kind: 'warning', min: 50, max: 69, label: 'Warning' },
  { kind: 'penalty', min: 0, max: 49, label: 'Retake week' },
]

async function createAccount(p: TPerson): Promise<string> {
  const { user } = must(
    `create account ${p.email} (run \`npx supabase db reset\` first if it exists)`,
    await service.auth.admin.createUser({
      email: p.email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { first_name: p.first, last_name: p.last }, // → profiles, via handle_new_user
    }),
  )
  return user.id
}

// --- The seed -------------------------------------------------------------------------------

async function main() {
  // 1. Accounts, and the platform admin
  const ids = new Map<string, string>()
  for (const p of [ADMIN, HEAD, TA, SENIOR, ...STUDENTS, APPLICANT]) ids.set(p.email, await createAccount(p))
  must('make platform admin', await service.from('platform_admins').insert({ id: ids.get(ADMIN.email) }))

  // 2. The head applies, the platform admin approves: Test School exists, with the head as its head
  const head = await signIn(HEAD.email)
  const application = must(
    'apply',
    await head
      .from('school_applications')
      .insert({
        school_name: 'Test School',
        website: 'https://testschool.test',
        size: '51-200',
        courses: 'Frontend bootcamp cohorts and a JavaScript basics evening course.',
      })
      .select('id')
      .single(),
  )
  const admin = await signIn(ADMIN.email)
  const tenantId = must('approve', await admin.rpc('approve_application', { p_application_id: application.id })) as string

  // 3a. Test School's own role, Senior TA (secret key until roles can be created in the app). It starts
  // as a copy of Test School's TA row; the head widens it in the matrix like any other change.
  const seniorRole = must(
    'create Senior TA role',
    await service.from('roles').insert({ tenant_id: tenantId, kind: 'staff', name: 'Senior TA' }).select('id').single(),
  )
  const SENIOR_ACTIONS = ['view_sheet', 'edit_grades', 'correct_closed_grades', 'close_month', 'edit_thresholds', 'manage_lessons', 'view_audit_log', 'invite_students']
  must('widen Senior TA', await head.rpc('save_role_permissions', {
    p_tenant_id: tenantId,
    p_cells: SENIOR_ACTIONS.map((action) => ({ role_id: seniorRole.id, action, scope: 'assigned_courses' })),
  }))

  // 3b. Members (secret key until the invite flow exists): the TA, the Senior TA and the students, accounts linked
  const members = must(
    'add members',
    await service
      .from('school_members')
      .insert(
        [{ ...TA, role_id: 2 }, { ...SENIOR, role_id: seniorRole.id }, ...STUDENTS.map((s) => ({ ...s, role_id: 3 }))].map((p) => ({
          tenant_id: tenantId,
          role_id: p.role_id,
          user_id: ids.get(p.email),
          email: p.email,
          first_name: p.first,
          last_name: p.last,
        })),
      )
      .select('id, email'),
  )
  const memberId = new Map(members.map((m) => [m.email, m.id]))

  // 4. Two courses. Cohort 7: Mon/Wed/Fri since September, the TA's course, September and
  // October get closed. JS Basics: Tue/Thu since October, the Senior TA's course, nothing closed
  // yet (so the Senior TA can "Close October" live; the TA can't, on either course).
  const cohort = must(
    'create Cohort 7',
    await head.rpc('create_course', {
      p_tenant_id: tenantId, p_name: 'Frontend Cohort 7', p_starts_on: '2026-09-01', p_ends_on: '2026-12-31', p_weekdays: [1, 3, 5],
    }),
  ) as string
  const basics = must(
    'create JS Basics',
    await head.rpc('create_course', {
      p_tenant_id: tenantId, p_name: 'JavaScript Basics', p_starts_on: '2026-10-05', p_ends_on: '2027-01-29', p_weekdays: [2, 4],
    }),
  ) as string

  const enrol = (courseId: string, emails: string[]) =>
    emails.map((e) => ({ tenant_id: tenantId, course_id: courseId, member_id: memberId.get(e) }))
  must(
    'enrol',
    await service.from('course_members').insert([
      ...enrol(cohort, [TA.email, ...STUDENTS.map((s) => s.email)]),
      ...enrol(basics, [SENIOR.email, ...STUDENTS.slice(0, 6).map((s) => s.email)]), // Ali is in both
    ]),
  )

  // 5. The head sets the bands' labels and makes each month's last lesson a ×2 test
  for (const courseId of [cohort, basics]) {
    must('set bands', await head.rpc('replace_threshold_rules', { p_course_id: courseId, p_bands: BANDS }))
    const lessons = must('read lessons', await head.from('lessons').select('id, lesson_date').eq('course_id', courseId).order('lesson_date'))
    const lastOfMonth = lessons.filter((l, i) => l.lesson_date.slice(0, 7) !== lessons[i + 1]?.lesson_date.slice(0, 7))
    for (const l of lastOfMonth) {
      must('make test lesson', await head.from('lessons').update({ weight: 2, topic: 'Monthly test' }).eq('id', l.id))
    }
  }

  // 6. Grades for every lesson up to today, one save per lesson as on the sheet. The TA grades
  // Cohort 7, the Senior TA grades JS Basics. About 1 cell in 20 stays empty (not graded).
  const rnd = prng(7)
  async function grade(client: SupabaseClient, courseId: string, students: TPerson[]) {
    const lessons = must('read lessons', await client.from('lessons').select('id, lesson_date').eq('course_id', courseId).lte('lesson_date', TODAY))
    for (const l of lessons) {
      const cells = students
        .filter(() => rnd() > 0.05)
        .map((s) => ({
          lesson_id: l.id,
          member_id: memberId.get(s.email),
          score: Math.max(0, Math.min(100, Math.round(s.skill! + (rnd() - 0.5) * 24))),
        }))
      must('save grades', await client.rpc('save_grades', { p_course_id: courseId, p_cells: cells }))
    }
    return lessons
  }
  const ta = await signIn(TA.email)
  const cohortLessons = await grade(ta, cohort, STUDENTS)
  await grade(await signIn(SENIOR.email), basics, STUDENTS.slice(0, 6))

  // A few second thoughts by the TA in November, so the history popover has more than one entry
  const november = cohortLessons.filter((l) => l.lesson_date >= '2026-11-01')
  for (const l of november.slice(0, 3)) {
    must('revise grade', await ta.rpc('save_grades', {
      p_course_id: cohort,
      p_cells: [{ lesson_id: l.id, member_id: memberId.get(STUDENTS[0].email), score: 80 + Math.round(rnd() * 15) }],
    }))
  }

  // The head re-enters four of this month's Cohort 7 grades (the two latest lessons, two students),
  // so those cells are the head's: with the TA's edit_grades on Own, exactly these lock for him
  for (const l of november.slice(-2)) {
    must('head enters grades', await head.rpc('save_grades', {
      p_course_id: cohort,
      p_cells: STUDENTS.slice(2, 4).map((s) => ({ lesson_id: l.id, member_id: memberId.get(s.email), score: 70 + Math.round(rnd() * 25) })),
    }))
  }

  // 7. The head closes September and October of Cohort 7: frozen, bands copied, outcomes stored
  for (const month of ['2026-09-01', '2026-10-01']) {
    must(`close ${month}`, await head.rpc('close_month', { p_course_id: cohort, p_month: month }))
  }

  // 8. One correction after the close, with its reason: Ali's October test was re-marked
  const octoberTest = cohortLessons.filter((l) => l.lesson_date.startsWith('2026-10')).at(-1)!
  must('correct grade', await head.rpc('correct_grade', {
    p_lesson_id: octoberTest.id, p_member_id: memberId.get(STUDENTS[0].email), p_score: 95, p_reason: 'Re-marked the October test: question 4 was graded against the wrong key',
  }))

  // 9. A second school's application, left pending for the platform admin
  const applicant = await signIn(APPLICANT.email)
  must('apply (Ilm Hub)', await applicant.from('school_applications').insert({
    school_name: 'Ilm Hub',
    website: 'https://ilmhub.test',
    size: '1-50',
    courses: 'Python for teenagers: two evening groups, three months each.',
  }))

  console.log(`Demo seeded. Password for every account: ${IS_LOCAL ? PASSWORD : '(DEMO_PASSWORD)'}`)
  for (const [window, p] of [['Platform admin', ADMIN], ['Head teacher', HEAD], ['TA', TA], ['Senior TA', SENIOR], ['Student', STUDENTS[0]], ['Applicant', APPLICANT]] as const) {
    console.log(`  ${window.padEnd(15)} ${p.email}`)
  }
}

await main()
