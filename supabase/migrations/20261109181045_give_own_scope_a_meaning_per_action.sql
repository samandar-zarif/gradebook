-- "Own" gets a meaning per action, and a role is offered only the scopes that mean something to it.
--
-- Until now has_permission's owner was always the student a row is about, so for a TA "own" was
-- empty on every action: no grade is ever about a TA. Own now means "records linked to this
-- person", and each caller names the link:
--
--   view_sheet             the student the grade is about    (students only: a partial sheet of
--                                                              "grades about me" is empty for staff)
--   view_audit_log         the student it's about, OR the editor who made the change
--   edit_grades            the cell's current author; an empty cell counts as the caller's
--   correct_closed_grades  the cell's current author, as for edit_grades
--
-- "Author" is whoever saved the cell's current score (grades.updated_by): if the head overwrites a
-- TA's score, it stops being the TA's. The ranks don't change: own (1) is still narrower than
-- assigned_courses (2), and every action still needs view_sheet on the course (has_permission
-- step 7), so an own-scope TA never reaches outside the courses they can see.


-- --- 1. Which role kinds may choose each (action, scope) -------------------------------------
-- action_scopes said which scopes make sense per action, for every role alike. That offered TAs
-- "own" on view_sheet, which does nothing for staff. role_kinds narrows a pair to the kinds it
-- means something for. The head has no cells, so only staff and student appear here.
alter table public.action_scopes
    add column role_kinds text[] not null default array['staff', 'student']
        check (cardinality(role_kinds) > 0 and role_kinds <@ array['staff', 'student']);

-- "Grades about me" is the student's sheet; for staff it is empty
update public.action_scopes set role_kinds = array['student']
where action = 'view_sheet' and scope = 'own';

-- New: own edits and corrections, "the cells I entered". Students can't edit grades at all
-- (their ceiling is none), so these are offered to staff only.
insert into public.action_scopes (action, scope, role_kinds) values
    ('edit_grades',           'own', array['staff']),
    ('correct_closed_grades', 'own', array['staff']);

-- A TA with view_sheet = own saw nothing; none is the same access, said honestly
update public.role_permissions rp set scope = 'none'
from public.roles r
where r.id = rp.role_id and r.kind = 'staff' and rp.action = 'view_sheet' and rp.scope = 'own';


-- --- 2. The matrix trigger also checks the role kind ------------------------------------------
-- Same function as before (steps 0-5), plus step 2b. The (action, scope) foreign key already
-- rejects pairs that exist for no one; this rejects a pair that exists, but not for this kind.
create or replace function public.check_permission_ceiling()
    returns trigger
    language plpgsql
    security definer
    set search_path to ''
    as $$
    declare
        v_kind      text;      -- the role's kind: head / staff / student
        v_new_rank  smallint;  -- rank of new.scope
        v_max_rank  smallint;  -- rank of the ceiling's max_scope
    begin
        -- 0. re-saving the same scope is always fine (a ceiling may have been lowered since)
        if tg_op = 'UPDATE' and new.scope = old.scope then return new; end if;

        -- 1. the role's kind
        select kind into v_kind
        from public.roles
        where id = new.role_id;

        -- 2. the head's permissions are fixed
        if v_kind = 'head' then
            raise exception 'head teacher permissions are fixed and not stored in the matrix' using errcode = '42501';
        end if;

        -- 2b. the scope must mean something for this kind of role (action_scopes.role_kinds)
        if not exists (
            select 1 from public.action_scopes a
            where a.action = new.action and a.scope = new.scope and v_kind = any (a.role_kinds)
        ) then
            raise exception 'this scope has no meaning for this role on this action' using errcode = '23514';
        end if;

        -- 3. rank of the new scope
        select rank into v_new_rank
        from public.scopes
        where id = new.scope;

        -- 4. rank of the ceiling; a missing ceiling counts as none
        select s.rank into v_max_rank
        from public.permission_ceilings c
        join public.scopes s on s.id = c.max_scope
        where c.role_kind = v_kind and c.action = new.action;

        v_max_rank := coalesce(v_max_rank, 0);

        -- 5. never above the ceiling
        if v_new_rank > v_max_rank then
            raise exception 'New scope exceeds the permission ceiling' using errcode = '23514';
        end if;
    return new;
end; $$;

revoke execute on function public.check_permission_ceiling() from public, anon, authenticated;


-- --- 3. grade_author: whose cell is it ------------------------------------------------------
-- has_permission's owner is a membership id, but grades.updated_by is an account (auth.users).
-- This turns a cell into the membership of whoever saved its current score, in the cell's school.
--   - an empty cell (no row) is the caller's: filling it makes it theirs
--   - a score saved without an account (seed scripts, the owner) belongs to no one: null, which
--     has_permission treats as "not yours"
-- Internal: only the definer functions below call it.
create or replace function public.grade_author(p_lesson_id uuid, p_member_id uuid)
    returns uuid
    language plpgsql
    stable
    security definer
    set search_path to ''
    as $$
declare
    v_grade  public.grades;
    v_author uuid;
begin
    select * into v_grade from public.grades g where g.lesson_id = p_lesson_id and g.member_id = p_member_id;

    if not found then
        select m.id into v_author
        from public.lessons l
        join public.school_members m on m.tenant_id = l.tenant_id
        where l.id = p_lesson_id and m.user_id = auth.uid() and m.removed_at is null;
        return v_author;
    end if;

    select m.id into v_author
    from public.school_members m
    where m.tenant_id = v_grade.tenant_id and m.user_id = v_grade.updated_by;
    return v_author;
end;
$$;

revoke execute on function public.grade_author(uuid, uuid) from public, anon, authenticated;


-- --- 4. save_grades: checked per cell -------------------------------------------------------
-- Unchanged except the permission check, which moves into the loop and names the cell's author:
-- assigned_courses and tenant pass for every cell as before; own passes only for the caller's
-- cells. Checked before the student check, so a forbidden caller always gets 42501.
-- Still one transaction: one forbidden cell and nothing is saved.
create or replace function public.save_grades(p_course_id uuid, p_cells jsonb)
    returns void
    language plpgsql
    security definer
    set search_path to ''
    as $$
declare
    v_tenant_id uuid;
    v_cell      jsonb;
    v_lesson_id uuid;
    v_member_id uuid;
    v_score     smallint;
begin
    select c.tenant_id into v_tenant_id from public.courses c where c.id = p_course_id;

    for v_cell in select * from jsonb_array_elements(p_cells) loop
        v_lesson_id := (v_cell ->> 'lesson_id')::uuid;
        v_member_id := (v_cell ->> 'member_id')::uuid;
        v_score     := (v_cell ->> 'score')::smallint;  -- JSON null → SQL null; 87.5 → error 22P02

        if not public.has_permission('edit_grades', p_course_id, public.grade_author(v_lesson_id, v_member_id)) then
            raise exception 'forbidden' using errcode = '42501';
        end if;

        -- Only active students of this course are graded (not staff, not removed people)
        if not exists (
            select 1
            from public.course_members cm
            join public.school_members m on m.id = cm.member_id
            join public.roles r on r.id = m.role_id
            where cm.course_id = p_course_id
              and cm.member_id = v_member_id
              and cm.removed_at is null
              and m.removed_at is null
              and r.kind = 'student'
        ) then
            raise exception 'not an active student of this course' using errcode = 'P0002';
        end if;

        if v_score is null then
            delete from public.grades g where g.lesson_id = v_lesson_id and g.member_id = v_member_id;
        else
            insert into public.grades (tenant_id, course_id, lesson_id, member_id, score, updated_by)
            values (v_tenant_id, p_course_id, v_lesson_id, v_member_id, v_score, auth.uid())
            on conflict (lesson_id, member_id) do update
                set score = excluded.score, updated_at = now(), updated_by = excluded.updated_by;
        end if;
    end loop;
end;
$$;

revoke execute on function public.save_grades(uuid, jsonb) from public, anon;
grant execute on function public.save_grades(uuid, jsonb) to authenticated;


-- --- 5. correct_grade: the cell's author too ------------------------------------------------
-- Unchanged except the permission check, which names the cell's author like save_grades.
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
    v_month  date;
begin
    select * into v_lesson from public.lessons l where l.id = p_lesson_id;
    if not found then
        raise exception 'lesson not found' using errcode = 'P0002';
    end if;

    if not public.has_permission('correct_closed_grades', v_lesson.course_id, public.grade_author(p_lesson_id, p_member_id)) then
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

    v_month := date_trunc('month', v_lesson.lesson_date)::date;
    if exists (
        select 1 from public.month_outcomes o
        where o.course_id = v_lesson.course_id and o.month = v_month and o.member_id = p_member_id
    ) then
        perform public.refresh_month_outcome(v_lesson.course_id, v_month, p_member_id);
    end if;
end;
$$;


-- --- 6. The audit log: about me, or by me ---------------------------------------------------
-- The student sees their own grades' history (member_id); a TA sees the changes they made
-- (changed_by, already a membership id). assigned_courses and tenant pass on either call.
drop policy "members see the grade history they may view" on public.grade_history;

create policy "members see the grade history they may view" on public.grade_history
    for select
    to authenticated
    using (
        public.has_permission('view_audit_log', course_id, member_id)
        or public.has_permission('view_audit_log', course_id, changed_by)
    );
