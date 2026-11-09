-- grade_history: every change to every grade, kept for good (the per-cell history popover).
--
-- Filled only by a trigger on grades, so nothing can change a grade without leaving a trace:
-- save_grades, correct_grade, seed scripts and the owner all go through it.
-- One row = one change of one cell: old_score → new_score. null means "no grade" (the cell was
-- empty before, or was cleared). reason is set only for corrections of closed months.
--
-- Kept forever, no retention rule: disputes start after outcomes are emailed, exactly when a
-- cleanup would have deleted the evidence. A busy course is ~36k small rows over its life.
--
-- No foreign keys to lessons or members: a log keeps the ids of what it describes even if those
-- rows are deleted later. Only the course link cascades (deleting a course deletes its history).
create table public.grade_history (
    id         bigint generated always as identity primary key,
    tenant_id  uuid not null,
    course_id  uuid not null,
    lesson_id  uuid not null,
    member_id  uuid not null,       -- the student whose grade changed
    old_score  smallint,            -- null: the cell was empty
    new_score  smallint,            -- null: the cell was cleared
    changed_by uuid,                -- the editor's membership in this school (names live there);
                                    -- null for writes without one (seed scripts, the owner)
    changed_at timestamptz not null default now(),
    reason     text check (reason = trim(reason) and char_length(reason) between 1 and 500),

    foreign key (tenant_id, course_id) references public.courses (tenant_id, id) on delete cascade
);

-- The popover reads one cell's history, newest first
create index grade_history_cell_idx on public.grade_history (lesson_id, member_id, changed_at desc);

alter table public.grade_history enable row level security;
revoke all on public.grade_history from public, anon, authenticated;
grant select on public.grade_history to authenticated;

-- view_audit_log: head always; TA up to assigned_courses and student up to own, if the matrix
-- allows (both default to none).
create policy "members see the grade history they may view" on public.grade_history
    for select
    to authenticated
    using (public.has_permission('view_audit_log', course_id, member_id));

-- --- The trigger: one history row per real change ---
create or replace function public.log_grade_change()
    returns trigger
    language plpgsql
    security definer
    set search_path to ''
    as $$
declare
    v_row public.grades := case when tg_op = 'DELETE' then old else new end;
begin
    -- Re-saving the same score is not a change
    if tg_op = 'UPDATE' and old.score = new.score then return null; end if;

    -- The grade is going because its course (or school) is being deleted: the course's history
    -- is deleted with it, so there is nothing to log. Logging here would point at the vanishing
    -- course and make the whole delete fail.
    if tg_op = 'DELETE' and not exists (select 1 from public.courses c where c.id = old.course_id) then
        return null;
    end if;

    insert into public.grade_history
        (tenant_id, course_id, lesson_id, member_id, old_score, new_score, changed_by, reason)
    values (
        v_row.tenant_id, v_row.course_id, v_row.lesson_id, v_row.member_id,
        case when tg_op = 'INSERT' then null else old.score end,
        case when tg_op = 'DELETE' then null else new.score end,
        (select m.id from public.school_members m
         where m.tenant_id = v_row.tenant_id and m.user_id = auth.uid()),
        nullif(current_setting('app.correction_reason', true), '')
    );
    return null; -- after trigger: the return value is ignored
end;
$$;

revoke execute on function public.log_grade_change() from public, anon, authenticated;

-- after, not before: only changes that actually happened are logged
create trigger grades_log_change
    after insert or update of score or delete on public.grades
    for each row execute function public.log_grade_change();

-- --- correct_grade: the one door into a closed month ---
-- CONTEXT: a closed-month grade is corrected by anyone with correct_closed_grades (default: head
-- only), with a required reason, written to the history. p_score null clears the cell.
-- The outcome recalculation is added together with month outcomes.
create or replace function public.correct_grade(
    p_lesson_id uuid,
    p_member_id uuid,
    p_score     smallint,
    p_reason    text
)
    returns void
    language plpgsql
    security definer
    set search_path to ''
    as $$
declare
    v_lesson public.lessons;
begin
    select * into v_lesson from public.lessons l where l.id = p_lesson_id;
    if not found then
        raise exception 'lesson not found' using errcode = 'P0002';
    end if;

    if not public.has_permission('correct_closed_grades', v_lesson.course_id) then
        raise exception 'forbidden' using errcode = '42501';
    end if;

    if not public.is_month_closed(v_lesson.course_id, v_lesson.lesson_date) then
        raise exception 'the month is open: use save_grades' using errcode = 'P0002';
    end if;

    if coalesce(trim(p_reason), '') = '' then
        raise exception 'a correction needs a reason' using errcode = '23514';
    end if;

    -- Opens the closed-month freeze for this transaction only, and becomes the history's reason
    perform set_config('app.correction_reason', trim(p_reason), true);

    if p_score is null then
        delete from public.grades g where g.lesson_id = p_lesson_id and g.member_id = p_member_id;
    else
        insert into public.grades (tenant_id, course_id, lesson_id, member_id, score, updated_by)
        values (v_lesson.tenant_id, v_lesson.course_id, p_lesson_id, p_member_id, p_score, auth.uid())
        on conflict (lesson_id, member_id) do update
            set score = excluded.score, updated_at = now(), updated_by = excluded.updated_by;
    end if;

    -- Close the door again: later statements in the same transaction are frozen as usual
    perform set_config('app.correction_reason', '', true);
end;
$$;

revoke execute on function public.correct_grade(uuid, uuid, smallint, text) from public, anon;
grant execute on function public.correct_grade(uuid, uuid, smallint, text) to authenticated;
