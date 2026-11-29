# CONTEXT.md — GradeBook (portfolio product case)

## Who I am and why this project exists

- I'm a React developer (3+ years, B2B production systems: data-heavy admin panels, dashboards, complex tables) positioning on Upwork as a **React/Next.js + Supabase developer specialised in permission systems and high-performance UI for B2B/B2C SaaS**.
- This app is my flagship portfolio piece. It must prove two things to non-technical founders and technical reviewers:
  1. **Permissions enforced in the database** (Supabase RLS + Postgres functions), proven by tests — not just hidden buttons.
  2. **A fast, modern spreadsheet-style UI** that stays smooth with thousands of editable cells.
- I am **learning Supabase, RLS and pgTAP while building this**. Build it in small phases. For each phase: explain the concepts, let me write or review the code, and ask me to predict what a policy allows or denies before running tests. Don't generate whole phases at once without explanation.

## Product

Grading and monthly rewards for short (2–3 month) bootcamps / info-business courses that use teaching assistants (TAs).

- A tenant (school, run by a head teacher) has many courses; each course has one grading sheet.
- Sheet: rows = students, columns = lessons (optionally several weighted criteria per lesson).
- At month end, scores are compared against per-course threshold bands → gift or penalty.
- Head teacher assigns TAs to specific courses. A TA on Course A must not see or touch Course B.

**Product rule: few details, each one perfect.** Keep the number of fields, options and features small, and spend the effort on making each one excellent (purpose, validation, wording, edge cases) instead of adding more. When a new detail is proposed, first ask whether an existing one can do the job.

## MVP flow (decided 2026-10)

1. **School application.** "Start a school" → confirm email with a code → application form → account exists but has no school, sees a "Your application is under review" screen (RLS returns nothing without a membership). A platform admin approves (creates the school, makes the applicant head teacher, emails them) or rejects with a reason (shown on the pending screen and emailed; they can edit and resubmit). Form fields, nothing more:
   - School name: required, 2–80 chars; becomes the school name.
   - Website or social link: required, valid http(s) URL (`https://` added if missing).
   - Approximate students: required, one of 1–50 / 51–200 / 201–1,000 / 1,000+.
   - Courses: required, 20–500 chars.
   - Anything else: optional, up to 1,000 chars.
   - Applicant name and email come from sign-up, not the form. Once submitted, the application is locked until a platform admin decides; only a rejection unlocks it, and editing a rejected application resubmits it (back to pending). Statuses: pending, approved, rejected (decided 2026-11-03).
   - Moderator checks: link is real and active, name matches link, email fits (school domain is strong evidence; Gmail gets a closer look), not a duplicate, description makes sense. Goal is stopping spam and impersonation, not proving ownership.
2. **Course.** Name, start and end date, optional weekdays (presets: Every day, Weekdays, Mon/Wed/Fri). Weekdays generate dated lessons once, as a template; no weekdays → zero lessons and an "Add lesson" button that suggests the next date. Weekdays are not stored: they only generate the lessons, which are the truth from then on (skip a holiday by deleting a lesson). "Add lesson" suggests the last lesson's date plus the gap between the last two (`starts_on` when there are none). No course colour: names tell courses apart; if a dot is ever wanted, the frontend derives it from the course id (decided 2026-11-07).
   - Lesson topic is optional; the column header always shows the number ("L23"). Hovering the header shows a read-only summary (topic, date, weight); clicking it opens a popover with the edit form (topic, date, weight, delete) for anyone with `manage_lessons`.
3. **People.** One school-wide People page (staff and students together; details under "Screens"). Invite modal: name, surname, email, role, courses; "Add more" checkbox bottom-left (keeps modal open, clears name/surname/email, keeps role and courses), "Add" bottom-right. The role list shows only what the inviter may add (TAs: Student only). The person appears in the list at once ("Invited" status, "Resend invite") and gets an invite email that signs them straight in. Invite links are valid for 7 days; after that "Resend" issues a new one, and the person can always sign in with a code from the sign-in form.
4. **Sign in.** One form, no course codes, no Staff/Student tabs: email → one email containing both a link and a 6-digit code → in. Optional password, set from the profile after first sign-in. Long sessions. The form never creates accounts. After submitting it always shows: "Check your inbox. If **<email>** is registered, we've sent a sign-in code. Didn't get it? Check the spelling or ask your teacher." (never reveals whether an email has an account).
5. **What each role sees.** Head teacher: courses, people, grading sheet, thresholds, month insights with "Close month", permission matrix. TA: assigned courses only; actions per the matrix. Student: own grades only (overall, per course, per month, per lesson); no classmates, no rank.
6. **Month close.** Manual, by the head teacher. Outcomes locked. Each student gets one email with their outcome; the head teacher gets a summary. No status emails during the month.

## Screens (MVP, decided 2026-10)

| Who            | Screens                                                                                                                                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Everyone       | Sign in · Check your inbox · Profile (set password) · School switcher (only with 2+ schools)                                                                                                                                       |
| Applicant      | Start a school (form) · Application under review / rejected                                                                                                                                                                        |
| Platform admin | Applications list · Application detail (approve / reject with reason)                                                                                                                                                              |
| Head teacher   | Courses · New course · People (+ invite modal) · Grading sheet (+ per-cell history popover, correct-closed-grade dialog) · Thresholds (with the month panel and close-month dialog; no separate insights page) · Permission matrix |
| TA             | Same pages, limited to assigned courses and to what the matrix allows                                                                                                                                                              |
| Student        | My grades (course → month → lessons) · Empty month                                                                                                                                                                                 |

No separate audit-log page in the MVP: the per-cell history popover is enough.

**People page (one list, staff and students):**

- Columns: person (avatar, name, email below) · role chip · course chips (course colour dot + name; first 2, then "+N") · status (Active / Invited with "Resend" / Removed).
- Toolbar: search (name or email) · role filter segmented All / TAs / Students (with counts) · course dropdown filter · "Invite" button. Removed people sit behind a "Removed (N)" link at the bottom, with "Restore".
- Course assignment inline: clicking a row's course chips opens a checkbox popover of courses. For a TA this is course staffing; for a student it is enrolment.
- Two different removals: the × on a course chip removes from that course only; "Remove from school" in the row menu revokes all access. Both are soft deletes.
- The head teacher's own row is pinned at the top and can't be removed.
- The invite modal pre-fills its course selection with the course filter currently applied.
- A course's student count elsewhere (course list, sheet header) links to People filtered to that course.
- TAs see the students of their assigned courses and the fellow TAs on those courses; what they can do with students follows the matrix (`invite_students`, `edit_students`, `remove_students`). Inviting or editing staff is head-only in the MVP (no `manage_staff` action until a custom Admin role needs it).
- Long lists (385+ rows) are virtualised like the grid.

## Stack (decided)

- **Frontend:** React + TypeScript + Vite, TanStack Query, TanStack Table + TanStack Virtual, Tailwind CSS + shadcn/ui, React Hook Form + Zod.
- **Backend:** Supabase — Postgres, Auth (email link + 6-digit code, optional password), RLS, Realtime (presence + cell updates), Edge Functions (Deno) for server-only work.
- **Payments (after MVP):** Stripe test mode (subscription per tenant; webhook in an Edge Function). In the MVP, schools are let in by moderator approval and monetisation is handled manually.
- **Email:** Resend (invites, month-end results).
- **Tests:** pgTAP (`supabase test db`) for RLS and SQL functions; Vitest for integration tests via supabase-js against local Supabase (signed in as different users) and for pure logic; `deno test` / `functions.invoke` for Edge Functions; a few Playwright flows at the end.
- **Tooling and deploy:** Supabase CLI; all schema changes in migration files; GitHub Actions CI; Vercel (static frontend) + hosted Supabase.
- **No Next.js in this project — deliberate.** All authorization lives in Postgres. A separate later project will cover Next.js as a server layer.

## Roles

- **Platform admin:** approves or rejects school applications; manages tenants; sets the permission **ceiling** (maximum scope each role kind may get, per action).
- **Tenant owner (head teacher):** creates courses, invites users, assigns TAs to courses, edits the tenant's permission matrix within the ceiling, can create custom roles. One head teacher per school in the MVP (co-owners later as Owner + Admins: the concerns are governance and billing, not the database).
- **TA, Student:** the other default roles.
- **MVP roles (decided 2026-10): exactly three — head teacher, TA, student.** No Teacher role and no custom roles yet, but stored as data so they scale.
  - `roles (id, tenant_id, kind, name)`. The three **system roles are shared by every school** (`tenant_id` null): the table starts with 3 rows, not 3 per school. Custom roles later are rows with the school's `tenant_id` and a base `kind` (staff or student) that decides which ceiling applies.
  - **Deferred until custom roles exist (decided 2026-11-01):** a trigger on `school_members` that rejects a `role_id` belonging to another school, and a policy letting members read their school's custom roles. In the MVP only the 3 system roles exist, so every role is valid in every school, and the client can't insert roles at all.
  - Everything references `role_id`. Each school's matrix is still its own (`role_permissions` is keyed by tenant), so sharing role rows never shares permissions.
  - **Head teacher always has every permission**, in every school. `has_permission` returns true for the head kind before reading the matrix; the matrix UI shows the head column as fixed (not editable).

## Permission model (the core showcase)

- A permission is **role × action × scope**.
  - Actions (extensible): `view_sheet`, `edit_grades`, `correct_closed_grades`, `invite_students` (add and enrol in courses), `edit_students` (name, course enrolment), `remove_students` (remove from course or school, restore), `edit_thresholds`, `close_month`, `manage_lessons`, `view_audit_log`, `manage_roles`.
  - Ceilings are keyed by role **kind** and action (the design locks individual role × action cells; decided 2026-10).
  - Ceiling semantics: the effective scope is `least(matrix scope, ceiling)`, computed inside `has_permission`, so lowering a ceiling takes effect at once for every school. A trigger also rejects writing a matrix scope above the ceiling, and the matrix UI disables those options.
  - Scopes, narrowest to widest: `none`, `own` (own row/records), `assigned_courses`, `tenant`. Stored in a `scopes (id, rank, label)` lookup table that the matrix and the ceilings reference; the trigger and `has_permission` compare scopes by `rank`, never by name (decided 2026-11-05).
  - **Not every scope makes sense for every action (decided 2026-11-06).** `own` means "records about yourself" (a student's own grades and their history). Most actions act on a whole course, so they have no "own" version: there is no "your own month" to close. `manage_roles` edits the school's matrix, so it is all-or-nothing.
    - Allowed scopes per action, stored in `action_scopes (action, scope)`:

      | Action | Allowed scopes |
      |---|---|
      | `view_sheet`, `view_audit_log` | none · own · assigned_courses · tenant |
      | `edit_grades`, `correct_closed_grades`, `invite_students`, `edit_students`, `remove_students`, `edit_thresholds`, `close_month`, `manage_lessons` | none · assigned_courses · tenant |
      | `manage_roles` | none · tenant |

    - The matrix and the ceilings both reference it with a composite foreign key `(action, scope) → action_scopes`, so the database rejects a meaningless pair such as `close_month` × `own`.
    - The matrix dropdown builds each row's options from `action_scopes` (then disables the ones above the ceiling), so the frontend never keeps its own copy of the list.
    - `none` is allowed for every action. A new action needs its `action_scopes` rows in the same migration that adds it.
- Stored as data:
  - `role_permissions(tenant_id, role_id, action, scope)`
  - `permission_ceilings(role_kind, action, max_scope)`
  - Lookup tables (changed only by migrations, read-only for the app): `scopes (id, rank, label)`, `actions (id, label)`, `action_scopes (action, scope)`
- Enforcement:
  - One function `has_permission(action, course_id)`: `security definer`, `stable`, fixed `search_path`.
  - All RLS policies call it. The UI only mirrors what the DB allows.
  - Index `tenant_id`, `course_id` and `user_id`; use `(select auth.uid())` inside policies.
- **Open decisions — do not hardcode:**
  - The default matrix values: seed a default that is easy to change.
  - What students can see: **decided for the MVP: own data only.** A leaderboard / anonymised whole-sheet view may come later as a tenant-level setting.
- Matrix editor UI: rows = actions, columns = roles, cell = scope dropdown; options above the ceiling are disabled.
- **Matrix rows (decided 2026-11-07):**
  - Every new school gets its default cells from an `after insert` trigger on `tenants` (TA and Student × every action), so every way of creating a school (approval, seed, tests) starts with a usable matrix. Defaults: TA `assigned_courses` for `view_sheet`, `edit_grades`, `manage_lessons`; Student `own` for `view_sheet`; everything else `none`. Changing the defaults later does not touch existing schools.
  - The head has no cells (fixed, bypasses the matrix); a trigger rejects them.
  - The client only updates `scope`, and only the head may (`is_school_head`), until `has_permission('manage_roles')` exists. Cells are never inserted or deleted from the app.
  - The ceiling trigger rejects any change to a scope above the ceiling; re-saving an unchanged scope is allowed, so a cell left above a later-lowered ceiling never blocks a save. Such a cell is capped by `least()` when used.

## Data model (initial)

`tenants`, `profiles` (user ↔ tenant, role), `roles` (system + custom), `role_permissions`, `permission_ceilings`, `courses`, `course_staff` (TA/teacher ↔ course), `enrollments` (student ↔ course), `lessons` (+ optional `lesson_criteria` with weights), `grades`, `grade_history` (who, when, old → new; filled by trigger), `closed_months` (one row per course and month, only once that month is closed; no row = open. Named so it can't be read as "one row per month"; decided 2026-11-08), `threshold_rules` (per course: score band → kind gift/none/warning/penalty + label; the bands cover 0–100 exactly once, saved as a whole set; every new course starts with the default bands), `closed_month_bands` (a closed month's copy of the bands) and `month_outcomes` (one per active student at close, pointing at that copy; named after `closed_months`; decided 2026-11-09), `subscriptions`, `invites`, `tenant_settings`.

**Decided (2026-10): one person can belong to several schools, with a different role in each.**

- `profiles` is one row per person (name); `school_members (user_id, tenant_id, role_id)` holds the many-to-many membership and replaces the tenant/role columns on `profiles`.
- **Decided 2026-10-31: no separate `students` table.** `school_members (tenant_id, role_id, first_name, last_name, email, user_id nullable, removed_at)` holds everyone, staff and students. The row exists from the moment the person is invited; `user_id` is linked when they accept. Status is derived: no `user_id` → Invited, `removed_at` → Removed, else Active. The `own` scope matches on `school_members.user_id`. Unique `(tenant_id, lower(email))`; one head per school; the head's row can't be removed.
- **Names live on the member row** (the school's record, editable with `edit_students`); `profiles` is only the person's own account. So a school can tell apart three "Ali Karimov"s in one course (e.g. "Ali Karimov (B)"), and a person in two schools can appear differently in each.
- **Courses (decided 2026-11-07):** `courses (tenant_id, name, starts_on, ends_on, archived_at)`. Names are unique per school, case-insensitive. An ended course is archived, not deleted: read-only history that its members still see (unlike `removed_at`, which revokes access).
- Course links for staff and students are one table: `course_members (tenant_id, course_id, member_id, removed_at)` (staffing for a TA, enrolment for a student), replacing `course_staff` and `enrollments`. Composite foreign keys on `(tenant_id, course_id)` and `(tenant_id, member_id)` make a cross-school link impossible. The × on a course chip sets `removed_at`; the row stays for the student's grade history, and re-adding clears it.
- Invite tokens live in their own `invites` table (RLS on, no policies; only Edge Functions touch it), never on the member row.
- Platform admins are a separate `platform_admins (user_id)` table (RLS on, no policies), read only through an `is_platform_admin()` definer function.
- Permission checks use the caller's membership **in the school that owns the course**, so schools never mix. Example: Dilnoza is head teacher of Test School and a student in Teacher Academy (two `school_members` rows, one login).
- `school_applications` (applicant, the five form fields, status pending/approved/rejected, rejection reason).
- The UI shows a school switcher only when the person belongs to more than one school.

## Key behaviours

- **Grade history:** every change logged by trigger; per-cell history popover; audit log view (permission-gated).
- **Month close:** a DB function, run in one transaction. It computes weighted scores, snapshots outcomes and locks the period. Later changes are explicit, logged adjustments.
- **Thresholds apply per month, at close:** the bands in force when a month is closed count for that whole month; closed months keep the bands they were closed with. Closing copies the bands into the month, so a later correction is recalculated against the month's own bands, not the edited ones. The total is rounded to one decimal (as the sheet shows it) and then to a whole number to find the band, exactly as the app does. A student with nothing graded that month gets an outcome with no total and no band, so the head's summary lists them; removed students and staff get none (decided 2026-11-09). Students read their course's bands (the student page shows the distance to the next band).
- **Corrections after close (decided 2026-10):** a month is never reopened. A closed-month grade can be corrected by anyone with `correct_closed_grades` (default: head teacher only; ceiling: none for students). A reason is **required** and enforced in the database, not just the form. The change is written to grade history with the reason; the student's outcome is recalculated, and if it changed they get one "your <month> result was updated" email. Grade history is therefore in the MVP.
- **Bulk save:** grid edits go through one RPC, not hundreds of requests.
- **Weighted total:** `sum(score × weight) / sum(weight)` over **graded lessons only**. An ungraded lesson is left out of both sums; an empty cell (not graded) and 0 (a real score) stay different all the way to the database. In the database an empty cell is **no row** and 0 is a row with score 0; clearing a cell deletes its row. Scores are whole numbers. Grades are written only through `save_grades` (open months; a batch is one transaction) and `correct_grade` (closed months, with a reason); the table has no write grants (decided 2026-11-08). Weight defaults to ×1, set per lesson by anyone with `manage_lessons`: ×0.5 to ×5 in steps of 0.5 (decided 2026-11-08). Scores are 0–100.
- **Lessons always have a date** (calendar date, no time; the school's time zone only defines "today"), because the date decides which month a lesson belongs to.
  - Changing a lesson's date re-sorts columns; moving it to another month recalculates both months.
  - Two lessons on the same date are allowed (kept in the order added). Dates outside the course start/end are allowed with a soft warning.
  - A lesson in a closed month can't change date or weight or be deleted, and no lesson can be moved into a closed month.
  - Deleting a lesson with grades asks for confirmation ("L7 has 312 grades. Delete them too?").
- **Removing a person** from a course or school is a soft delete: hidden, access revoked, grades kept, "Restore" available. Permanent delete (anonymising, since closed months must not change) is after the MVP.
- **Billing:** the plan limits number of courses/TAs, enforced server-side (DB or Edge Function, never only in the UI).

## Performance goals (measure and report in README)

- About 300 students × 40 lessons (~12k cells) scrolls and edits smoothly (virtualised).
- Keyboard navigation; paste a block from Excel/Google Sheets; optimistic updates with rollback.
- Realtime presence: show which TA is editing which cell.
- Record: initial grid render time, save latency, cell count.

## Testing goals (the proof)

- pgTAP tests for every role, including operations that **must be denied**: cross-tenant, cross-course, student editing grades, TA editing thresholds, edits after month close.
- Vitest "attacker" tests: sign in as seeded users via supabase-js (publishable key) and attempt forbidden reads/writes.
- Edge Functions: Stripe webhook rejects bad signatures and applies a duplicate event only once.
- When a bug is fixed, add a test that would have caught it.

## Phases

1. Local Supabase setup, schema and migrations, seed (2 tenants, several courses, TAs with different assignments, a 300-student course).
2. `has_permission`, RLS on all tables, pgTAP tests for each role.
3. Auth (email link + code, optional password), school application + platform-admin approval, invites, courses, TA assignment; Vitest attacker tests.
4. Grading grid: virtualisation, editing, paste, bulk-save RPC, Realtime presence.
5. Grade history, thresholds, month close, outcomes, student view, month-end email.
6. Permission matrix editor + ceiling editor.
7. Demo polish:
   - demo with real accounts: one Chrome profile per seeded user (no "view as" switcher, no demo bar);
   - "try to break it" page;
   - README case study;
   - CI;
   - deploy;
   - Loom video.
8. After MVP: Stripe billing + plan limits (Edge Function webhook).

## Out of scope

AI features, native mobile apps, analytics beyond the monthly summary, real payments, i18n, Next.js.

Not in the MVP (later): billing and plans, leaderboards, parent/guardian emails, permanent delete, co-owners, per-lesson criteria, status emails during the month.

## Case study framing (README)

Problem → how permissions are enforced (RLS + `has_permission`) → how it's proven (pgTAP + attacker tests + break-it page) → performance numbers → screenshots/video.

## Working conventions for Claude Code

- Every schema change goes in a new migration; never edit applied migrations.
- Explain each RLS policy in plain words (who can do what, and why) in a comment above it.
- Prefer small commits per phase step; run `supabase db reset` and the tests after each step.
- Keep secrets out of the client: only the publishable key in the frontend. The secret key is used only in Edge Functions / seed scripts.
