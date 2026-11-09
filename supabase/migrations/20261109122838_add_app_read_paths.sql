-- What the app needs to read and save that the tables alone don't give it, found while wiring the
-- frontend to the database.

-- --- school_members: who may see whose name ---
-- Until now: the head sees everyone, and everyone sees their own rows. A TA's sheet needs its
-- students' names, the course list its staff, the history popover its editors.

-- Staff who see a course's sheet see the people linked to it (students and co-staff), removed
-- links included, as on the sheet's history. A student never matches: has_permission without an
-- owner is false for the own scope, so students don't see classmates.
create policy "course staff see the people of their courses" on public.school_members
    for select
    to authenticated
    using (exists (
        select 1 from public.course_members cm
        where cm.member_id = school_members.id
          and public.has_permission('view_sheet', cm.course_id)
    ));

-- "Am I an active member of this school?" Definer, because a school_members policy can't read
-- school_members itself: RLS would apply to that read too, and recurse.
create or replace function public.is_school_member(p_tenant_id uuid)
    returns boolean
    language sql
    stable
    security definer
    set search_path to ''
    as $$
    select exists (
        select 1 from public.school_members m
        where m.tenant_id = p_tenant_id and m.user_id = auth.uid() and m.removed_at is null
    );
$$;

revoke execute on function public.is_school_member(uuid) from public, anon;
grant execute on function public.is_school_member(uuid) to authenticated;

-- Everyone in a school sees its head: the head closes months and corrects grades, so their name
-- appears on every sheet and history.
create policy "members see their school's head" on public.school_members
    for select
    to authenticated
    using (role_id = 1 and public.is_school_member(tenant_id));

-- --- course_summaries: one row per course on the Courses page ---
-- The current month is today's month, kept inside the course's dates. Its average is the mean of
-- the active students' weighted totals (graded students only), computed like month_outcomes.
-- Definer, so it can count and name people; the where clause keeps it to courses the caller may
-- see as staff (students have their own page).
create or replace function public.course_summaries()
    returns table (
        id                   uuid,
        tenant_id            uuid,
        name                 text,
        starts_on            date,
        ends_on              date,
        archived_at          timestamptz,
        student_count        int,
        lesson_count         int,
        staff                text[],  -- "First Last" of active staff, by first name
        current_month        date,
        current_month_closed boolean,
        current_month_avg    numeric,
        last_edit_at         timestamptz,
        last_edit_by         text
    )
    language sql
    stable
    security definer
    set search_path to ''
    as $$
    with visible as (
        select c.*,
               greatest(date_trunc('month', c.starts_on),
                        least(date_trunc('month', current_date), date_trunc('month', c.ends_on)))::date as month
        from public.courses c
        where public.has_permission('view_sheet', c.id)
    ),
    active as (
        select cm.course_id, cm.member_id, r.kind, m.first_name, m.last_name
        from public.course_members cm
        join public.school_members m on m.id = cm.member_id
        join public.roles r on r.id = m.role_id
        where cm.removed_at is null and m.removed_at is null
    ),
    totals as (
        select v.id as course_id,
               round(sum(g.score * l.weight) / sum(l.weight), 1) as total
        from visible v
        join active a on a.course_id = v.id and a.kind = 'student'
        join public.grades g on g.course_id = v.id and g.member_id = a.member_id
        join public.lessons l on l.id = g.lesson_id
        where l.lesson_date >= v.month and l.lesson_date < v.month + interval '1 month'
        group by v.id, a.member_id
    )
    select
        v.id, v.tenant_id, v.name, v.starts_on, v.ends_on, v.archived_at,
        (select count(*)::int from active a where a.course_id = v.id and a.kind = 'student'),
        (select count(*)::int from public.lessons l where l.course_id = v.id),
        coalesce((select array_agg(a.first_name || ' ' || a.last_name order by a.first_name)
                  from active a where a.course_id = v.id and a.kind <> 'student'), '{}'),
        v.month,
        public.is_month_closed(v.id, v.month),
        (select round(avg(t.total), 1) from totals t where t.course_id = v.id),
        last.updated_at,
        (select m.first_name || ' ' || m.last_name from public.school_members m
         where m.tenant_id = v.tenant_id and m.user_id = last.updated_by)
    from visible v
    left join lateral (
        select g.updated_at, g.updated_by from public.grades g
        where g.course_id = v.id order by g.updated_at desc limit 1
    ) last on true
    order by v.name;
$$;

revoke execute on function public.course_summaries() from public, anon;
grant execute on function public.course_summaries() to authenticated;

-- --- list_applications: the platform admin's applications list ---
-- The applicant's name and email live in profiles and auth.users, which no client reads.
create or replace function public.list_applications()
    returns table (
        id               uuid,
        school_name      text,
        website          text,
        size             text,
        courses          text,
        notes            text,
        status           text,
        rejection_reason text,
        created_at       timestamptz,
        reviewed_at      timestamptz,
        applicant_email  text,
        applicant_name   text
    )
    language plpgsql
    stable
    security definer
    set search_path to ''
    as $$
begin
    if not public.is_platform_admin() then
        raise exception 'forbidden' using errcode = '42501';
    end if;

    return query
    select a.id, a.school_name, a.website, a.size, a.courses, a.notes, a.status, a.rejection_reason,
           a.created_at, a.reviewed_at, u.email::text, trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, ''))
    from public.school_applications a
    join auth.users u on u.id = a.applicant_id
    left join public.profiles p on p.id = a.applicant_id
    order by (a.status = 'pending') desc, a.created_at desc;
end;
$$;

revoke execute on function public.list_applications() from public, anon;
grant execute on function public.list_applications() to authenticated;

-- --- save_role_permissions: the Permission matrix's save ---
-- p_cells: [{"role_id": 2, "action": "edit_grades", "scope": "tenant"}, …], only the changed cells.
-- One call is one transaction: the ceiling trigger checks every cell, and one rejected cell
-- (23514) saves none of them.
create or replace function public.save_role_permissions(p_tenant_id uuid, p_cells jsonb)
    returns void
    language plpgsql
    security definer
    set search_path to ''
    as $$
declare
    v_cell jsonb;
begin
    if not public.is_school_head(p_tenant_id) then
        raise exception 'forbidden' using errcode = '42501';
    end if;

    for v_cell in select * from jsonb_array_elements(p_cells) loop
        update public.role_permissions rp
        set scope = v_cell ->> 'scope'
        where rp.tenant_id = p_tenant_id
          and rp.role_id = (v_cell ->> 'role_id')::int
          and rp.action = v_cell ->> 'action';
        if not found then
            raise exception 'no such matrix cell' using errcode = 'P0002';
        end if;
    end loop;
end;
$$;

revoke execute on function public.save_role_permissions(uuid, jsonb) from public, anon;
grant execute on function public.save_role_permissions(uuid, jsonb) to authenticated;
