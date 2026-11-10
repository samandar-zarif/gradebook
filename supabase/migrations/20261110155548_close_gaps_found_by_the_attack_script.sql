-- Gaps found by scripts/attack.ts (npm run attack), which tries every role against the real API.
-- Each was a real hole that the pgTAP tests didn't cover; each now has a test in
-- supabase/tests/attack_findings.test.sql.
--
--   1. A TA removed from a course could still save grades there.  has_permission's scopes nest
--      (assigned_courses includes own), and own only asked "is this record linked to you?", with
--      no course check. Since own got per-action owners (cell author, editor), a TA's own cells
--      matched in ANY course, also after removal, and the view_sheet requirement (step 7) passed
--      the same way. Fix: for staff, own also needs an active link to the course. Students keep
--      own without it: their grades stay theirs to read after they leave a course.
--   2. A removed TA could still read the course's lessons, bands and closed months:
--      is_course_member counts removed links (on purpose, for students' history), for staff too.
--   3. A TA without edit_grades could delete a graded lesson, and its grades with it:
--      manage_lessons was a back door around edit_grades.
--   4. correct_grade could store a grade for a staff member (save_grades only grades students).


-- --- 1. has_permission: own stays inside the courses staff are on --------------------------
-- Same function as in 20261109141001, except step 6 (v_linked).
create or replace function public.has_permission(
    p_action          text,
    p_course_id       uuid,
    p_owner_member_id uuid default null
)
    returns boolean
    language plpgsql
    stable
    security definer
    set search_path to ''
    as $$
declare
    v_tenant_id uuid;
    v_archived  boolean;
    v_member_id uuid;      -- the caller's membership in the course's school
    v_role_id   integer;
    v_kind      text;
    v_rank      smallint;  -- effective scope: least(matrix, ceiling)
    v_linked    boolean;   -- the caller is actively staffed on / enrolled in the course
begin
    -- 1. The course decides the school
    select 
        course.tenant_id, 
        (course.archived_at is not null) 
    into 
        v_tenant_id, 
        v_archived -- here even if archived_at is a timestamp, 'is not null' checks if it's null or not, so a boolean is returned
    from public.courses course
    where course.id = p_course_id;

    if v_tenant_id is null then return false; end if;

    -- 2. The caller's active membership in that school
    select 
        member.id, 
        member.role_id, 
        platform_role.kind 
    into 
        v_member_id, 
        v_role_id, v_kind
    from public.school_members member
    join public.roles platform_role 
    on platform_role.id = member.role_id
    where member.tenant_id = v_tenant_id
      and member.user_id = auth.uid()
      and member.removed_at is null; -- not removed

    if v_member_id is null then return false; end if;

    -- 3. An archived course is read-only history, for everyone
    --    (an unknown action counts as not read-only, so it is denied too)
    if v_archived and not coalesce((select a.is_read_only from public.actions a where a.id = p_action), false) then
        return false;
    end if;

    -- 4. The head can do everything in their school
    if v_kind = 'head' then return true; end if;

    -- 5. Effective rank = least(matrix cell, ceiling). A missing cell or ceiling counts as none (0).
    --    coalesce is required: least() ignores nulls, so least(null, 2) would be 2 (fail open).
    select least(
        coalesce((select matrix_scope.rank
                  from public.role_permissions rp -- the matrix
                  join public.scopes matrix_scope on matrix_scope.id = rp.scope
                  where rp.tenant_id = v_tenant_id and rp.role_id = v_role_id and rp.action = p_action), 0),
        coalesce((select ceiling_scope.rank
                  from public.permission_ceilings pc -- the ceiling
                  join public.scopes ceiling_scope on ceiling_scope.id = pc.max_scope
                  where pc.role_kind = v_kind and pc.action = p_action), 0)
    ) into v_rank;

    -- 6. Scopes nest: a wider scope includes the narrower ones
    v_linked := exists (                                          -- an active link to this course
        select 1 from public.course_members cm
        where cm.course_id = p_course_id
          and cm.member_id = v_member_id
          and cm.removed_at is null);
    if not (v_rank >= 3                                            -- tenant: any course in the school
        or (v_rank >= 2 and v_linked)                             -- assigned_courses: an active link
        or (v_rank >= 1 and coalesce(p_owner_member_id = v_member_id, false)  -- own: the row is the caller's,
            and (v_kind = 'student' or v_linked)))                -- and staff act only on their courses
        -- (without coalesce a null owner makes the whole answer NULL, and "if not has_permission(...)" never fires)
    then
        return false;
    end if;

    -- 7. Every other action needs the sheet too, for the same course and owner
    return p_action = 'view_sheet' or public.has_permission('view_sheet', p_course_id, p_owner_member_id);
end;
$$;


-- --- 2. is_course_member: removed links count for students only ----------------------------
-- Removed links counted for everyone, so a student keeps their course history after leaving
-- it (a deliberate choice, tested in has_permission.test.sql). For staff that meant a TA taken
-- off a course kept reading its lessons, bands and closed months. Staff now need an active link.
create or replace function public.is_course_member(p_course_id uuid)
    returns boolean
    language sql
    stable
    security definer
    set search_path to ''
    as $$
    select exists (
        select 1
        from public.course_members cm
        join public.school_members m on m.id = cm.member_id
        join public.roles r on r.id = m.role_id
        where cm.course_id = p_course_id
          and m.user_id = auth.uid()
          and m.removed_at is null
          and (cm.removed_at is null or r.kind = 'student')
    );
$$;


-- --- 3. Deleting a graded lesson needs edit_grades too ---------------------------------------
-- A lesson's grades go with it, so a lesson that has grades can be deleted only by someone who
-- may change every grade of the course (has_permission without an owner: own scope isn't enough,
-- the lesson holds other people's cells). An ungraded lesson needs manage_lessons only, as before.
-- The grades subquery runs with the caller's RLS: anyone with manage_lessons also has view_sheet
-- on the course (has_permission step 7), so they see every grade of the lesson.
drop policy "manage_lessons can delete lessons" on public.lessons;

create policy "manage_lessons can delete lessons" on public.lessons
    for delete
    to authenticated
    using (
        public.has_permission('manage_lessons', course_id)
        and (
            public.has_permission('edit_grades', course_id)
            or not exists (select 1 from public.grades g where g.lesson_id = lessons.id)
        )
    );


-- --- 4. correct_grade: students only -----------------------------------------------------------
-- Same function as in 20261109181045, plus the student check (after the permission check, so a
-- forbidden caller still gets 42501 first).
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

    -- Only students of the course get grades (never staff). Unlike save_grades, a student who left
    -- the course after the close may still be corrected: their closed month's result stays theirs.
    if not exists (
        select 1
        from public.course_members cm
        join public.school_members m on m.id = cm.member_id
        join public.roles r on r.id = m.role_id
        where cm.course_id = v_lesson.course_id
          and cm.member_id = p_member_id
          and r.kind = 'student'
    ) then
        raise exception 'not a student of this course' using errcode = 'P0002';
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
