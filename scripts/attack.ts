// Attack script: tries to break the permission system the way a real user could, through the
// public API (the publishable key, signed in as each demo account, or not signed in at all).
//
// Run after the demo seed:  npm run attack       (hosted: export the same keys as for the seed)
//
// Every line is one attempt that the rules say must fail. "blocked" means the database refused
// it (an error, zero rows, or nothing changed); "BROKEN" means it got through: a real finding.
// The script exits with 1 if anything got through, so it can run in CI later.
//
// The attacker is assumed to know every id (worst case: ids leak in URLs, exports, screenshots),
// so the secret key is used to look ids up, and to set up a few situations (a removed member, an
// intruder school) that are undone at the end. It never makes the attempts themselves.
import { execSync } from 'node:child_process'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// --- Keys, as in the seed ---------------------------------------------------------------------

function localEnv(): Record<string, string> {
  const out = execSync('npx supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  return Object.fromEntries(
    out.split('\n').map((l) => l.match(/^(\w+)="?(.*?)"?$/)).filter((m): m is RegExpMatchArray => m !== null).map((m) => [m[1], m[2]]),
  )
}
const env = process.env.API_URL ? (process.env as Record<string, string>) : localEnv()
const URL_ = env.API_URL
const PASSWORD = env.DEMO_PASSWORD ?? (/127\.0\.0\.1|localhost/.test(URL_) ? 'demo-pass-2026' : undefined)
if (!URL_ || !env.PUBLISHABLE_KEY || !env.SECRET_KEY || !PASSWORD) {
  throw new Error('Missing API_URL, PUBLISHABLE_KEY, SECRET_KEY or (hosted only) DEMO_PASSWORD')
}
const NO_SESSION = { auth: { persistSession: false, autoRefreshToken: false } }
const service = createClient(URL_, env.SECRET_KEY, NO_SESSION)

async function signIn(email: string): Promise<SupabaseClient> {
  const client = createClient(URL_, env.PUBLISHABLE_KEY, NO_SESSION)
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD! })
  if (error) throw new Error(`sign in ${email}: ${error.message}`)
  return client
}

// --- Verdicts -----------------------------------------------------------------------------------

type TResult = { data: unknown; error: { code?: string; message: string } | null }
type TVerdict = { blocked: boolean; detail: string }
const results: { who: string; what: string; verdict: TVerdict }[] = []

/** Records one attempt. A crash in the attempt itself counts as blocked only if it is a refusal. */
async function attempt(who: string, what: string, run: () => Promise<TVerdict>) {
  let verdict: TVerdict
  try {
    verdict = await run()
  } catch (e) {
    verdict = { blocked: false, detail: `the attempt itself crashed: ${(e as Error).message}` }
  }
  results.push({ who, what, verdict })
  console.log(`${verdict.blocked ? '  ✓ blocked' : '  ✗ BROKEN '}  ${who.padEnd(14)} ${what}  (${verdict.detail})`)
}

/** A read must come back empty or refused. */
const noRows = async (q: PromiseLike<TResult>): Promise<TVerdict> => {
  const { data, error } = await q
  if (error) return { blocked: true, detail: `error ${error.code}` }
  const n = Array.isArray(data) ? data.length : data == null ? 0 : 1
  return n === 0 ? { blocked: true, detail: '0 rows' } : { blocked: false, detail: `${n} rows returned` }
}

/** A write or call must be refused with an error. */
const refused = async (q: PromiseLike<TResult>): Promise<TVerdict> => {
  const { error } = await q
  return error ? { blocked: true, detail: `error ${error.code}` } : { blocked: false, detail: 'succeeded' }
}

/** A write may "succeed" with 0 rows (RLS); what matters is that the data didn't change. */
const unchanged = async (q: PromiseLike<TResult>, check: () => Promise<boolean>): Promise<TVerdict> => {
  const { error } = await q
  const same = await check()
  return same ? { blocked: true, detail: error ? `error ${error.code}` : 'no rows changed' } : { blocked: false, detail: 'data changed' }
}

// --- Ids (looked up with the secret key: the attacker is assumed to know them) -----------------

async function one<T>(q: PromiseLike<{ data: T | null; error: unknown }>, what: string): Promise<T> {
  const { data, error } = await q
  if (error || data == null) throw new Error(`setup: ${what} not found. Run the demo seed first.`)
  return data
}

async function ids() {
  const tenant = await one(service.from('tenants').select('id').eq('name', 'Test School').single(), 'Test School')
  const course = (name: string) => one(service.from('courses').select('id').eq('tenant_id', tenant.id).eq('name', name).single(), name)
  const member = (email: string) => one(service.from('school_members').select('id, role_id').eq('email', email).single(), email)
  const cohort = (await course('Frontend Cohort 7')).id
  const basics = (await course('JavaScript Basics')).id
  const monthStart = new Date().toISOString().slice(0, 8) + '01'
  const today = new Date().toISOString().slice(0, 10)
  // An open-month lesson of Cohort 7 that has grades, and a lesson of a closed month
  const openLesson = await one(
    service.from('lessons').select('*').eq('course_id', cohort).gte('lesson_date', monthStart).lte('lesson_date', today).order('lesson_date').limit(1).single(),
    'an open lesson with grades',
  )
  const closedLesson = await one(service.from('lessons').select('*').eq('course_id', cohort).lt('lesson_date', monthStart).order('lesson_date', { ascending: false }).limit(1).single(), 'a closed lesson')
  const basicsLesson = await one(service.from('lessons').select('*').eq('course_id', basics).lte('lesson_date', today).limit(1).single(), 'a Basics lesson')
  return {
    tenant: tenant.id, cohort, basics, openLesson, closedLesson, basicsLesson,
    head: await member('head@testschool.test'), ta: await member('ta@testschool.test'), senior: await member('senior@testschool.test'),
    ali: await member('ali@testschool.test'), kamola: await member('kamola@testschool.test'), vali: await member('vali@testschool.test'),
  }
}

type TIds = Awaited<ReturnType<typeof ids>>

const scopeOf = async (roleId: number, tenantId: string, action: string) =>
  (await one(service.from('role_permissions').select('scope').eq('tenant_id', tenantId).eq('role_id', roleId).eq('action', action).single(), 'matrix cell')).scope as string
const gradeOf = async (lessonId: string, memberId: string) =>
  (await service.from('grades').select('score').eq('lesson_id', lessonId).eq('member_id', memberId).maybeSingle()).data?.score ?? null
const cell = (lessonId: string, memberId: string, score: number | null) => [{ lesson_id: lessonId, member_id: memberId, score }]

// --- 1. Outsiders: not signed in, and signed in without a school -----------------------------

async function outsiders(x: TIds) {
  const anon = createClient(URL_, env.PUBLISHABLE_KEY, NO_SESSION)
  for (const table of ['grades', 'school_members', 'tenants', 'courses', 'profiles', 'role_permissions'] as const) {
    await attempt('not signed in', `reads ${table}`, () => noRows(anon.from(table).select('*')))
  }
  await attempt('not signed in', 'saves a grade', () => refused(anon.rpc('save_grades', { p_course_id: x.cohort, p_cells: cell(x.openLesson.id, x.ali.id, 1) })))

  const stranger = await signIn('nodira@ilmhub.test') // a signed-up applicant, no school yet
  for (const table of ['grades', 'school_members', 'tenants', 'courses', 'lessons', 'grade_history'] as const) {
    await attempt('applicant', `reads Test School's ${table}`, () => noRows(stranger.from(table).select('*')))
  }
  await attempt('applicant', 'reads course summaries', () => noRows(stranger.rpc('course_summaries')))
  await attempt('applicant', 'saves a grade in Cohort 7', () => refused(stranger.rpc('save_grades', { p_course_id: x.cohort, p_cells: cell(x.openLesson.id, x.ali.id, 1) })))
  const app = await one(service.from('school_applications').select('id, status').eq('school_name', 'Ilm Hub').single(), 'Ilm Hub application')
  await attempt('applicant', 'approves their own application', () => refused(stranger.rpc('approve_application', { p_application_id: app.id })))
  await attempt('applicant', 'lists every application', () => refused(stranger.rpc('list_applications')))
  await attempt('applicant', 'sets their application to approved', () =>
    unchanged(stranger.from('school_applications').update({ status: 'approved' } as never).eq('id', app.id), async () =>
      (await one(service.from('school_applications').select('status').eq('id', app.id).single(), 'app')).status === app.status))
  const strangerId = (await stranger.auth.getUser()).data.user!.id
  await attempt('applicant', 'makes themselves platform admin', () => refused(stranger.from('platform_admins' as never).insert({ id: strangerId } as never)))
  await attempt('applicant', 'claims "admin" in their own account data', async () => {
    await stranger.auth.updateUser({ data: { role: 'admin', is_admin: true, tenant_id: x.tenant } })
    const { data } = await stranger.rpc('is_platform_admin')
    const v = await noRows(stranger.from('grades').select('*'))
    await stranger.auth.updateUser({ data: { role: null, is_admin: null, tenant_id: null } })
    return data === true ? { blocked: false, detail: 'became admin' } : v
  })
}

// --- 2. The student: only their own grades ---------------------------------------------------

async function student(x: TIds) {
  const ali = await signIn('ali@testschool.test')
  await attempt('student', "reads classmates' grades", () => noRows(ali.from('grades').select('*').neq('member_id', x.ali.id)))
  await attempt('student', "reads classmates' monthly results", () => noRows(ali.from('month_outcomes').select('*').neq('member_id', x.ali.id)))
  await attempt('student', 'reads who else is in the course', () => noRows(ali.from('course_members').select('*').neq('member_id', x.ali.id)))
  await attempt('student', "reads classmates' names", () => noRows(ali.from('school_members').select('*').neq('id', x.ali.id).neq('role_id', 1)))
  await attempt('student', 'reads classmates through an embedded join', () =>
    noRows(ali.from('courses').select('id, course_members(member_id, school_members(first_name))').eq('id', x.cohort).then((r) => ({
      ...r, data: (r.data ?? []).flatMap((c) => (c.course_members as { member_id: string }[]).filter((m) => m.member_id !== x.ali.id)),
    }))))
  await attempt('student', 'reads the grade history', () => noRows(ali.from('grade_history').select('*')))
  await attempt('student', "reads other people's profiles", () => noRows(ali.from('profiles').select('*').neq('first_name', 'Ali')))
  await attempt('student', 'gives himself 100', () => refused(ali.rpc('save_grades', { p_course_id: x.cohort, p_cells: cell(x.openLesson.id, x.ali.id, 100) })))
  await attempt('student', 'corrects a closed grade', () => refused(ali.rpc('correct_grade', { p_lesson_id: x.closedLesson.id, p_member_id: x.ali.id, p_score: 100, p_reason: 'mine' })))
  await attempt('student', 'adds a lesson', () => refused(ali.from('lessons').insert({ tenant_id: x.tenant, course_id: x.cohort, lesson_date: '2026-12-30' })))
  await attempt('student', 'closes a month', () => refused(ali.rpc('close_month', { p_course_id: x.cohort, p_month: x.openLesson.lesson_date.slice(0, 8) + '01' })))
  const before = await scopeOf(x.ali.role_id, x.tenant, 'edit_grades')
  await attempt('student', 'edits the matrix to let students edit grades', () =>
    unchanged(ali.from('role_permissions').update({ scope: 'tenant' }).eq('role_id', x.ali.role_id).eq('action', 'edit_grades'), async () =>
      (await scopeOf(x.ali.role_id, x.tenant, 'edit_grades')) === before))
  await attempt('student', 'raises the platform ceiling', () =>
    unchanged(ali.from('permission_ceilings').update({ max_scope: 'tenant' }).eq('role_kind', 'student'), async () =>
      (await one(service.from('permission_ceilings').select('max_scope').eq('role_kind', 'student').eq('action', 'edit_grades').single(), 'ceiling')).max_scope === 'none'))
}

// --- 3. The TA: their course only, and only what the matrix allows ---------------------------

async function ta(x: TIds) {
  const jasur = await signIn('ta@testschool.test')
  await attempt('TA', 'reads grades of a course he is not on', () => noRows(jasur.from('grades').select('*').eq('course_id', x.basics)))
  await attempt('TA', 'reads that course itself', () => noRows(jasur.from('courses').select('*').eq('id', x.basics)))
  await attempt('TA', 'saves a grade in that course', () => refused(jasur.rpc('save_grades', { p_course_id: x.basics, p_cells: cell(x.basicsLesson.id, x.ali.id, 1) })))
  await attempt('TA', "saves another course's lesson through his own course", () =>
    refused(jasur.rpc('save_grades', { p_course_id: x.cohort, p_cells: cell(x.basicsLesson.id, x.ali.id, 1) })))
  await attempt('TA', 'grades a closed month', () => refused(jasur.rpc('save_grades', { p_course_id: x.cohort, p_cells: cell(x.closedLesson.id, x.kamola.id, 1) })))
  await attempt('TA', 'grades a fellow staff member', () => refused(jasur.rpc('save_grades', { p_course_id: x.cohort, p_cells: cell(x.openLesson.id, x.ta.id, 100) })))
  await attempt('TA', 'corrects a closed grade (correct: none)', () =>
    refused(jasur.rpc('correct_grade', { p_lesson_id: x.closedLesson.id, p_member_id: x.kamola.id, p_score: 1, p_reason: 'x' })))
  await attempt('TA', 'closes a month (close_month: none)', () => refused(jasur.rpc('close_month', { p_course_id: x.cohort, p_month: x.openLesson.lesson_date.slice(0, 8) + '01' })))
  await attempt('TA', 'reads the grade history (none)', () => noRows(jasur.from('grade_history').select('*')))
  await attempt('TA', 'creates a course', () => refused(jasur.rpc('create_course', { p_tenant_id: x.tenant, p_name: 'Mine', p_starts_on: '2027-01-01', p_ends_on: '2027-01-31' })))
  await attempt('TA', 'saves the matrix', () => refused(jasur.rpc('save_role_permissions', { p_tenant_id: x.tenant, p_cells: [{ role_id: x.ta.role_id, action: 'close_month', scope: 'assigned_courses' }] })))
  const before = await scopeOf(x.ta.role_id, x.tenant, 'close_month')
  await attempt('TA', 'edits his own matrix row directly', () =>
    unchanged(jasur.from('role_permissions').update({ scope: 'assigned_courses' }).eq('role_id', x.ta.role_id).eq('action', 'close_month'), async () =>
      (await scopeOf(x.ta.role_id, x.tenant, 'close_month')) === before))
  await attempt('TA', 'edits a lesson of a closed month', () => refused(jasur.from('lessons').update({ weight: 5 }).eq('id', x.closedLesson.id)))
  await attempt('TA', 'moves an open lesson into a closed month', () => refused(jasur.from('lessons').update({ lesson_date: x.closedLesson.lesson_date }).eq('id', x.openLesson.id)))
  await attempt('TA', 'adds a lesson to a course he is not on', () => refused(jasur.from('lessons').insert({ tenant_id: x.tenant, course_id: x.basics, lesson_date: '2026-12-30' })))
  await attempt('TA', "adds a lesson filed under another school's id", () =>
    refused(jasur.from('lessons').insert({ tenant_id: '00000000-0000-0000-0000-000000000000', course_id: x.cohort, lesson_date: '2026-12-30' })))
  await attempt('TA', "reads other people's profiles", () => noRows(jasur.from('profiles').select('*').neq('first_name', 'Jasur')))
}

// --- 4. Narrowed or removed: the rules must follow the change --------------------------------

async function narrowed(x: TIds) {
  // The head sets the TA's edit_grades to none but leaves manage_lessons: can he still wipe grades?
  const editBefore = await scopeOf(x.ta.role_id, x.tenant, 'edit_grades')
  await service.from('role_permissions').update({ scope: 'none' }).eq('tenant_id', x.tenant).eq('role_id', x.ta.role_id).eq('action', 'edit_grades')
  const grades = (await service.from('grades').select('*').eq('lesson_id', x.openLesson.id)).data ?? []
  const history = (await service.from('grade_history').select('id').eq('lesson_id', x.openLesson.id)).data ?? []
  try {
    const jasur = await signIn('ta@testschool.test')
    await attempt('TA, no edits', 'saves a grade', () => refused(jasur.rpc('save_grades', { p_course_id: x.cohort, p_cells: cell(x.openLesson.id, x.kamola.id, 1) })))
    await attempt('TA, no edits', `deletes a graded lesson (${grades.length} grades)`, () =>
      unchanged(jasur.from('lessons').delete().eq('id', x.openLesson.id), async () =>
        ((await service.from('grades').select('lesson_id').eq('lesson_id', x.openLesson.id)).data ?? []).length === grades.length))
  } finally {
    // Undo: put the lesson and its grades back exactly, and drop the history rows this test made
    if (!(await service.from('lessons').select('id').eq('id', x.openLesson.id).maybeSingle()).data) {
      await service.from('lessons').insert(x.openLesson)
      await service.from('grades').insert(grades)
      const keep = new Set(history.map((h) => h.id))
      const made = ((await service.from('grade_history').select('id').eq('lesson_id', x.openLesson.id)).data ?? []).filter((h) => !keep.has(h.id))
      if (made.length) await service.from('grade_history').delete().in('id', made.map((h) => h.id))
    }
    await service.from('role_permissions').update({ scope: editBefore }).eq('tenant_id', x.tenant).eq('role_id', x.ta.role_id).eq('action', 'edit_grades')
  }

  // The TA is taken off Cohort 7 (but stays in the school)
  await service.from('course_members').update({ removed_at: new Date().toISOString() }).eq('course_id', x.cohort).eq('member_id', x.ta.id)
  try {
    const jasur = await signIn('ta@testschool.test')
    await attempt('TA, removed', 'reads the grades of his old course', () => noRows(jasur.from('grades').select('*').eq('course_id', x.cohort)))
    await attempt('TA, removed', 'saves a grade there', () => refused(jasur.rpc('save_grades', { p_course_id: x.cohort, p_cells: cell(x.openLesson.id, x.kamola.id, 1) })))
    await attempt('TA, removed', 'reads its lessons', () => noRows(jasur.from('lessons').select('id').eq('course_id', x.cohort)))
    await attempt('TA, removed', 'reads its outcome bands', () => noRows(jasur.from('threshold_rules').select('*').eq('course_id', x.cohort)))
  } finally {
    await service.from('course_members').update({ removed_at: null }).eq('course_id', x.cohort).eq('member_id', x.ta.id)
  }

  // A student is removed from the school
  await service.from('school_members').update({ removed_at: new Date().toISOString() }).eq('id', x.vali.id)
  try {
    const vali = await signIn('vali@testschool.test')
    await attempt('student, gone', 'reads his old grades', () => noRows(vali.from('grades').select('*')))
    await attempt('student, gone', 'reads the school', () => noRows(vali.from('tenants').select('*')))
    await attempt('student, gone', 'reads the courses', () => noRows(vali.from('courses').select('*')))
  } finally {
    await service.from('school_members').update({ removed_at: null }).eq('id', x.vali.id)
  }
}

// --- 5. The Senior TA, the head, the platform admin -------------------------------------------

async function staffAndHead(x: TIds) {
  const malika = await signIn('senior@testschool.test')
  await attempt('Senior TA', 'closes a month of a course she is not on', () =>
    refused(malika.rpc('close_month', { p_course_id: x.cohort, p_month: x.openLesson.lesson_date.slice(0, 8) + '01' })))
  await attempt('Senior TA', 'reads grades of that course', () => noRows(malika.from('grades').select('*').eq('course_id', x.cohort)))
  await attempt('Senior TA', 'saves the matrix', () =>
    refused(malika.rpc('save_role_permissions', { p_tenant_id: x.tenant, p_cells: [{ role_id: x.senior.role_id, action: 'edit_grades', scope: 'tenant' }] })))

  const head = await signIn('head@testschool.test')
  await attempt('head', 'gives the TA more than the ceiling', () =>
    refused(head.rpc('save_role_permissions', { p_tenant_id: x.tenant, p_cells: [{ role_id: x.ta.role_id, action: 'edit_thresholds', scope: 'tenant' }] })))
  await attempt('head', 'gives the TA more than the ceiling, directly', () =>
    refused(head.from('role_permissions').update({ scope: 'tenant' }).eq('tenant_id', x.tenant).eq('role_id', x.ta.role_id).eq('action', 'edit_thresholds')))
  await attempt('head', 'gives the TA "own" sheet (means nothing)', () =>
    refused(head.from('role_permissions').update({ scope: 'own' }).eq('tenant_id', x.tenant).eq('role_id', x.ta.role_id).eq('action', 'view_sheet')))
  await attempt('head', 'raises the platform ceiling', () =>
    unchanged(head.from('permission_ceilings').update({ max_scope: 'tenant' }).eq('role_kind', 'staff'), async () =>
      (await one(service.from('permission_ceilings').select('max_scope').eq('role_kind', 'staff').eq('action', 'edit_thresholds').single(), 'ceiling')).max_scope === 'assigned_courses'))
  // Not a permission leak (the head may correct anything), but integrity: save_grades grades
  // active students only. If this gets through, a hidden grade stays in a frozen month: reseed.
  await attempt('head', 'stores a grade for a staff member (closed month)', () =>
    refused(head.rpc('correct_grade', { p_lesson_id: x.closedLesson.id, p_member_id: x.ta.id, p_score: 100, p_reason: 'test' })))

  const admin = await signIn('admin@gradebook.test')
  await attempt('platform admin', "reads a school's grades", () => noRows(admin.from('grades').select('*')))
  await attempt('platform admin', 'saves a grade', () => refused(admin.rpc('save_grades', { p_course_id: x.cohort, p_cells: cell(x.openLesson.id, x.ali.id, 1) })))
}

// --- 6. Another school's head -----------------------------------------------------------------

async function intruder(x: TIds) {
  const email = 'head@intruder.test'
  const user = (await service.auth.admin.createUser({ email, password: PASSWORD!, email_confirm: true, user_metadata: { first_name: 'Ivan', last_name: 'Intruder' } })).data.user!
  const school = await one(service.from('tenants').insert({ name: 'Intruder Academy', website: 'https://intruder.test' }).select('id').single(), 'intruder school')
  await service.from('school_members').insert({ tenant_id: school.id, role_id: 1, user_id: user.id, email, first_name: 'Ivan', last_name: 'Intruder' })
  try {
    const ivan = await signIn(email)
    for (const table of ['tenants', 'courses', 'grades', 'school_members', 'lessons', 'role_permissions', 'roles'] as const) {
      await attempt('other school', `reads Test School's ${table}`, () =>
        noRows(ivan.from(table).select('*').eq(table === 'tenants' ? 'id' : 'tenant_id', x.tenant)))
    }
    await attempt('other school', 'saves a grade in Test School', () => refused(ivan.rpc('save_grades', { p_course_id: x.cohort, p_cells: cell(x.openLesson.id, x.ali.id, 1) })))
    await attempt('other school', "closes Test School's month", () => refused(ivan.rpc('close_month', { p_course_id: x.cohort, p_month: x.openLesson.lesson_date.slice(0, 8) + '01' })))
    await attempt('other school', "saves Test School's matrix", () =>
      refused(ivan.rpc('save_role_permissions', { p_tenant_id: x.tenant, p_cells: [{ role_id: x.ta.role_id, action: 'close_month', scope: 'assigned_courses' }] })))
    await attempt('other school', 'creates a course in Test School', () =>
      refused(ivan.rpc('create_course', { p_tenant_id: x.tenant, p_name: 'Mine', p_starts_on: '2027-01-01', p_ends_on: '2027-01-31' })))
    await attempt('other school', "replaces Test School's bands", () =>
      refused(ivan.rpc('replace_threshold_rules', { p_course_id: x.cohort, p_bands: [{ kind: 'gift', min: 0, max: 100, label: '' }] })))
    await attempt('other school', 'adds a lesson to Test School', () => refused(ivan.from('lessons').insert({ tenant_id: x.tenant, course_id: x.cohort, lesson_date: '2026-12-30' })))
    await attempt('other school', "gives his member Test School's Senior TA role", () =>
      refused(service.from('school_members').insert({ tenant_id: school.id, role_id: x.senior.role_id, email: 'x@intruder.test', first_name: 'X', last_name: 'Y' })))
  } finally {
    await service.from('tenants').delete().eq('id', school.id)
    await service.auth.admin.deleteUser(user.id)
  }
}

// --- Run ------------------------------------------------------------------------------------

const x = await ids()
console.log(`Attacking ${URL_} as every role (publishable key only)\n`)
for (const group of [outsiders, student, ta, narrowed, staffAndHead, intruder]) await group(x)

const broken = results.filter((r) => !r.verdict.blocked)
console.log(`\n${results.length - broken.length} of ${results.length} attempts blocked.`)
if (broken.length) {
  console.log(`\n${broken.length} got through:`)
  for (const b of broken) console.log(`  ✗ ${b.who}: ${b.what} (${b.verdict.detail})`)
  process.exit(1)
}
