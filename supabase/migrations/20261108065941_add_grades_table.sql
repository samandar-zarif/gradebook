-- grades: one row per graded cell of the sheet (a lesson × a student).
--
-- An empty cell is NO ROW, and 0 is a row with score 0: "not graded" and "scored zero" can never
-- be confused. The weighted total sums only existing rows, which is exactly CONTEXT's
-- "graded lessons only". Clearing a cell deletes its row.
--
-- The app never writes this table directly (no insert/update/delete grants). Grades change only
-- through save_grades (open months, below) and, later, correct_grade (closed months, with a reason).
create table public.grades (
    tenant_id  uuid not null,
    course_id  uuid not null,
    lesson_id  uuid not null,
    member_id  uuid not null,  -- the student
    score      smallint not null check (score between 0 and 100),
    updated_at timestamptz not null default now(),
    updated_by uuid references auth.users (id) on delete set null,

    primary key (lesson_id, member_id), -- one score per cell
    foreign key (tenant_id, course_id) references public.courses (tenant_id, id) on delete cascade,
    -- the lesson and the student must both belong to the grade's course
    foreign key (course_id, lesson_id) references public.lessons (course_id, id) on delete cascade,
    foreign key (course_id, member_id) references public.course_members (course_id, member_id) on delete cascade
);

create index grades_course_id_idx on public.grades (course_id); -- the sheet loads a whole course
create index grades_member_id_idx on public.grades (member_id); -- a student loads their own grades

alter table public.grades enable row level security;
revoke all on public.grades from public, anon, authenticated;
grant select on public.grades to authenticated;

-- Head and tenant scope: the whole sheet. TA (assigned_courses): their courses' sheets.
-- Student (own): only their own grades, removed-from-course history included.
create policy "members see the grades they may view" on public.grades
    for select
    to authenticated
    using (public.has_permission('view_sheet', course_id, member_id));

-- --- A closed month's grades are frozen ---
-- Fires for every write, owner and definer functions included. correct_grade (later) is the one
-- door into a closed month: it sets app.correction_reason for its transaction, and the grade
-- history trigger stores that reason with the change.
create or replace function public.protect_closed_month_grades()
    returns trigger
    language plpgsql
    security definer
    set search_path to ''
    as $$
    declare
        v_row public.grades := case when tg_op = 'DELETE' then old else new end;
    begin
        if public.is_month_closed(
            v_row.course_id,
            (select l.lesson_date from public.lessons l where l.id = v_row.lesson_id))
        and coalesce(current_setting('app.correction_reason', true), '') = '' then
            raise exception 'grades of a closed month change only through a correction with a reason'
                using errcode = '23514';
        end if;

        if tg_op = 'DELETE' then return old; end if;
        return new;
end;
$$;

revoke execute on function public.protect_closed_month_grades() from public, anon, authenticated;

create trigger grades_protect_closed_month
    before insert or update or delete on public.grades
    for each row execute function public.protect_closed_month_grades();

-- --- save_grades: the sheet's save, for open months ---
-- p_cells: a JSON array of {"lesson_id": …, "member_id": …, "score": 0-100 | null}.
-- null clears the cell. One call is one transaction: if any cell is invalid, nothing is saved.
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
    if not public.has_permission('edit_grades', p_course_id) then
        raise exception 'forbidden' using errcode = '42501';
    end if;

    select c.tenant_id into v_tenant_id from public.courses c where c.id = p_course_id;

    for v_cell in select * from jsonb_array_elements(p_cells) loop
        v_lesson_id := (v_cell ->> 'lesson_id')::uuid;
        v_member_id := (v_cell ->> 'member_id')::uuid;
        v_score     := (v_cell ->> 'score')::smallint;  -- JSON null → SQL null; 87.5 → error 22P02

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
