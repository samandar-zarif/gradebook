-- closed_months: one row per course per month that has been CLOSED. Nothing else.
--
-- Why rows exist only for closed months:
--   A month is open by default: lessons are added, grades are entered, nothing needs to be set up.
--   Closing is the only event that changes a month (outcomes are locked, emails go out), so it is
--   the only thing stored. "Is November open?" = "is there no row for November?".
--   - No rows to pre-create: a new course, or a lesson dated next spring, needs no setup step.
--   - Nothing to forget or get out of sync: a month can't be "open" in one place and "closed" in
--     another, because the row is the only place the state lives.
--   - Never reopened (CONTEXT: "a month is never reopened"): rows are only ever inserted, by the
--     close_month RPC, and never updated or deleted from the app. Corrections after close go
--     through correct_grade, with a reason, instead.
--
-- Why not "periods": the earlier plan called this table periods, which reads as "one row per
-- month, open or closed". With rows only for closed months, closed_months says exactly what a
-- row is. A month is identified by its first day (2026-11-01 = November 2026).
create table public.closed_months (
    tenant_id uuid not null,
    course_id uuid not null,
    month     date not null constraint closed_months_first_day check (extract(day from month) = 1),
    closed_at timestamptz not null default now(),
    closed_by uuid references auth.users (id) on delete set null, -- null once that account is deleted

    primary key (course_id, month), -- a course's month is closed at most once
    foreign key (tenant_id, course_id) references public.courses (tenant_id, id) on delete cascade
);

alter table public.closed_months enable row level security;
revoke all on public.closed_months from public, anon, authenticated;

-- Everyone who sees the course sees which of its months are closed (the sheet locks those
-- columns, a student's month view shows "final"). Writes: only close_month (security definer).
grant select on public.closed_months to authenticated;

create policy "members see closed months of courses they see" on public.closed_months
    for select
    to authenticated
    using (public.has_permission('view_sheet', course_id) or public.is_course_member(course_id));

-- --- A closed month's lessons are frozen ---
-- CONTEXT: a lesson in a closed month can't change date or weight or be deleted, and no lesson
-- can be added to or moved into a closed month. The topic stays editable (it changes no score).
-- A trigger, because the rule depends on another table; it fires for everyone, owner included.
create or replace function public.is_month_closed(p_course_id uuid, p_day date)
    returns boolean
    language sql
    stable
    security definer
    set search_path to ''
    as $$
    select exists (
        select 1 from public.closed_months cm
        where cm.course_id = p_course_id
          and cm.month = date_trunc('month', p_day)::date
    );
$$;

revoke execute on function public.is_month_closed(uuid, date) from public, anon;
grant execute on function public.is_month_closed(uuid, date) to authenticated;

create or replace function public.protect_closed_month_lessons()
    returns trigger
    language plpgsql
    security definer
    set search_path to ''
    as $$
begin
    -- The lesson's current month (update, delete) must be open
    if tg_op in ('UPDATE', 'DELETE') and public.is_month_closed(old.course_id, old.lesson_date) then
        raise exception 'this lesson belongs to a closed month' using errcode = '23514';
    end if;

    -- The month it is added to or moved into (insert, update) must be open
    if tg_op in ('INSERT', 'UPDATE') and public.is_month_closed(new.course_id, new.lesson_date) then
        raise exception 'lessons cannot be added to or moved into a closed month' using errcode = '23514';
    end if;

    if tg_op = 'DELETE' then return old; end if;
    return new;
end;
$$;

revoke execute on function public.protect_closed_month_lessons() from public, anon, authenticated;

-- "update of lesson_date, weight": a topic-only edit doesn't fire it
create trigger lessons_protect_closed_month
    before insert or update of lesson_date, weight or delete on public.lessons
    for each row execute function public.protect_closed_month_lessons();
