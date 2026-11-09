-- create_course: the head's "New course" form, in one transaction.
--
-- CONTEXT (courses): name, start and end date, optional weekdays. The weekdays are not stored:
-- they generate the dated lessons once, as a template, and the lessons are the truth from then on
-- (a holiday is skipped by deleting its lesson). No weekdays → no lessons, and the sheet offers
-- "Add lesson". The default bands come from the courses trigger, so the new course is ready to
-- grade and to close.
--
-- p_weekdays: ISO day numbers, 1 = Monday … 7 = Sunday. The presets are Every day {1..7},
-- Weekdays {1,2,3,4,5} and Mon/Wed/Fri {1,3,5}. null or {} → no lessons.
-- Returns the new course's id, so the app can open its sheet.
create or replace function public.create_course(
    p_tenant_id uuid,
    p_name      text,
    p_starts_on date,
    p_ends_on   date,
    p_weekdays  smallint[] default null
)
    returns uuid
    language plpgsql
    security definer
    set search_path to ''
    as $$
declare
    v_course_id uuid;
begin
    -- Creating courses isn't in the permission matrix: it's the head's, like the matrix itself
    if not public.is_school_head(p_tenant_id) then
        raise exception 'forbidden' using errcode = '42501';
    end if;

    if exists (select 1 from unnest(p_weekdays) d where d is null or d not between 1 and 7) then
        raise exception 'weekdays are 1 (Monday) to 7 (Sunday)' using errcode = '23514';
    end if;

    -- The table's checks do the rest: name 2-80 characters (23514), ends_on >= starts_on (23514),
    -- a name the school already uses, in any letter case (23505)
    insert into public.courses (tenant_id, name, starts_on, ends_on)
    values (p_tenant_id, trim(p_name), p_starts_on, p_ends_on)
    returning id into v_course_id;

    -- One lesson per chosen weekday between the start and the end, both included
    insert into public.lessons (tenant_id, course_id, lesson_date)
    select p_tenant_id, v_course_id, d::date
    from generate_series(p_starts_on, p_ends_on, interval '1 day') d
    where extract(isodow from d)::smallint = any (p_weekdays);

    return v_course_id;
end;
$$;

revoke execute on function public.create_course(uuid, text, date, date, smallint[]) from public, anon;
grant execute on function public.create_course(uuid, text, date, date, smallint[]) to authenticated;
