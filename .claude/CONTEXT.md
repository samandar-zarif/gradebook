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

## Stack (decided)

- **Frontend:** React + TypeScript + Vite, TanStack Query, TanStack Table + TanStack Virtual, Tailwind CSS + shadcn/ui, React Hook Form + Zod.
- **Backend:** Supabase — Postgres, Auth (magic link), RLS, Realtime (presence + cell updates), Edge Functions (Deno) for server-only work.
- **Payments:** Stripe test mode (subscription per tenant; webhook in an Edge Function).
- **Email:** Resend (invites, month-end results).
- **Tests:** pgTAP (`supabase test db`) for RLS and SQL functions; Vitest for integration tests via supabase-js against local Supabase (signed in as different users) and for pure logic; `deno test` / `functions.invoke` for Edge Functions; a few Playwright flows at the end.
- **Tooling and deploy:** Supabase CLI; all schema changes in migration files; GitHub Actions CI; Vercel (static frontend) + hosted Supabase.
- **No Next.js in this project — deliberate.** All authorization lives in Postgres. A separate later project will cover Next.js as a server layer.

## Roles

- **Platform admin:** manages tenants; sets the permission **ceiling** (maximum scope any role may get, per action).
- **Tenant owner (head teacher):** creates courses, invites users, assigns TAs to courses, edits the tenant's permission matrix within the ceiling, can create custom roles.
- **Teacher, TA, Student:** default roles. Custom roles are possible per tenant.

## Permission model (the core showcase)

- A permission is **role × action × scope**.
  - Actions (extensible): `view_sheet`, `edit_grades`, `manage_students`, `edit_thresholds`, `close_month`, `manage_lessons`, `view_audit_log`, `manage_roles`.
  - Scopes: `own` (own row/records), `assigned_courses`, `tenant`.
- Stored as data:
  - `role_permissions(tenant_id, role_id, action, scope)`
  - `permission_ceilings(action, max_scope)`
- Enforcement:
  - One function `has_permission(action, course_id)`: `security definer`, `stable`, fixed `search_path`.
  - All RLS policies call it. The UI only mirrors what the DB allows.
  - Index `tenant_id`, `course_id` and `user_id`; use `(select auth.uid())` inside policies.
- **Open decisions — do not hardcode:**
  - The default matrix values: seed a default that is easy to change.
  - What students can see (own row only vs. whole sheet, possibly anonymized): a tenant-level setting.
- Matrix editor UI: rows = actions, columns = roles, cell = scope dropdown; options above the ceiling are disabled.

## Data model (initial)

`tenants`, `profiles` (user ↔ tenant, role), `roles` (system + custom), `role_permissions`, `permission_ceilings`, `courses`, `course_staff` (TA/teacher ↔ course), `enrollments` (student ↔ course), `lessons` (+ optional `lesson_criteria` with weights), `grades`, `grade_history` (who, when, old → new; filled by trigger), `periods` (monthly, open/closed), `threshold_rules` (per course: score band → gift/penalty), `period_outcomes` (snapshot at close), `subscriptions`, `invites`, `tenant_settings`.

## Key behaviours

- **Grade history:** every change logged by trigger; per-cell history popover; audit log view (permission-gated).
- **Month close:** a DB function, run in one transaction. It computes weighted scores, snapshots outcomes and locks the period. Later changes are explicit, logged adjustments.
- **Bulk save:** grid edits go through one RPC, not hundreds of requests.
- **Billing:** the plan limits number of courses/TAs, enforced server-side (DB or Edge Function, never only in the UI).

## Performance goals (measure and report in README)

- About 300 students × 40 lessons (~12k cells) scrolls and edits smoothly (virtualised).
- Keyboard navigation; paste a block from Excel/Google Sheets; optimistic updates with rollback.
- Realtime presence: show which TA is editing which cell.
- Record: initial grid render time, save latency, cell count.

## Testing goals (the proof)

- pgTAP tests for every role, including operations that **must be denied**: cross-tenant, cross-course, student editing grades, TA editing thresholds, edits after month close.
- Vitest "attacker" tests: sign in as seeded users via supabase-js (anon key) and attempt forbidden reads/writes.
- Edge Functions: Stripe webhook rejects bad signatures and applies a duplicate event only once.
- When a bug is fixed, add a test that would have caught it.

## Phases

1. Local Supabase setup, schema and migrations, seed (2 tenants, several courses, TAs with different assignments, a 300-student course).
2. `has_permission`, RLS on all tables, pgTAP tests for each role.
3. Auth (magic link), tenants, invites, courses, TA assignment; Vitest attacker tests.
4. Grading grid: virtualisation, editing, paste, bulk-save RPC, Realtime presence.
5. Grade history, thresholds, month close, outcomes, student view, month-end email.
6. Permission matrix editor + ceiling editor.
7. Stripe billing + plan limits (Edge Function webhook).
8. Demo polish:
   - role switcher ("view as" head teacher / TA / student);
   - "try to break it" page;
   - README case study;
   - CI;
   - deploy;
   - Loom video.

## Out of scope

AI features, native mobile apps, analytics beyond the monthly summary, real payments, i18n, Next.js.

## Case study framing (README)

Problem → how permissions are enforced (RLS + `has_permission`) → how it's proven (pgTAP + attacker tests + break-it page) → performance numbers → screenshots/video.

## Working conventions for Claude Code

- Every schema change goes in a new migration; never edit applied migrations.
- Explain each RLS policy in plain words (who can do what, and why) in a comment above it.
- Prefer small commits per phase step; run `supabase db reset` and the tests after each step.
- Keep secrets out of the client: only the anon key in the frontend. The service-role key is used only in Edge Functions / seed scripts.
