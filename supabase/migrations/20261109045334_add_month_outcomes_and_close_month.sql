-- Month close: closed_month_bands, month_outcomes and close_month (CONTEXT's period_outcomes;
-- "month" to match closed_months).
--
-- CONTEXT: the bands in force when a month is closed count for that whole month, and closed
-- months keep the bands they were closed with. So closing a month copies the course's bands into
-- closed_month_bands, and every outcome of that month points at that copy. Editing the bands
-- later changes neither the copy nor the outcomes, and a correction recalculates against the copy.
--
-- month_outcomes: one row per student who was an active student of the course when the month was
-- closed. total is the month's weighted total rounded to one decimal, exactly as the sheet shows
-- it; the band is found with total rounded to a whole number, exactly as the app's bandFor does.
-- A student with no graded lesson that month gets a row with total null and no band: the head's
-- summary lists them instead of leaving them out silently.

-- --- closed_month_bands: a closed month's copy of the course's bands ---
create table public.closed_month_bands (
    tenant_id uuid not null,
    course_id uuid not null,
    month     date not null,
    min_score smallint not null,
    max_score smallint not null,
    kind      text not null,
    label     text not null,

    primary key (course_id, month, min_score),
    foreign key (tenant_id, course_id) references public.courses (tenant_id, id) on delete cascade,
    foreign key (course_id, month) references public.closed_months (course_id, month) on delete cascade
);
-- No checks repeated here: rows are only ever copied from threshold_rules, which has them.

alter table public.closed_month_bands enable row level security;
revoke all on public.closed_month_bands from public, anon, authenticated;
grant select on public.closed_month_bands to authenticated;

-- The same readers as threshold_rules: staff of the course and its members
create policy "members see the bands of closed months" on public.closed_month_bands
    for select
    to authenticated
    using (public.has_permission('view_sheet', course_id) or public.is_course_member(course_id));

-- --- month_outcomes ---
create table public.month_outcomes (
    tenant_id  uuid not null,
    course_id  uuid not null,
    month      date not null,
    member_id  uuid not null,          -- the student
    total      numeric(4,1),           -- null: nothing graded that month
    min_score  smallint,               -- the band (its min_score in the month's copy); null with total
    updated_at timestamptz not null default now(), -- the close, or the last correction

    primary key (course_id, month, member_id),
    -- graded students have a band, ungraded students have none
    constraint month_outcomes_band_iff_total check ((total is null) = (min_score is null)),
    foreign key (tenant_id, course_id) references public.courses (tenant_id, id) on delete cascade,
    foreign key (course_id, member_id) references public.course_members (course_id, member_id) on delete cascade,
    -- the band comes from this month's copy (not checked while min_score is null)
    foreign key (course_id, month, min_score)
        references public.closed_month_bands (course_id, month, min_score) on delete cascade
);

create index month_outcomes_member_id_idx on public.month_outcomes (member_id); -- a student's own outcomes

alter table public.month_outcomes enable row level security;
revoke all on public.month_outcomes from public, anon, authenticated;
grant select on public.month_outcomes to authenticated;

-- Same as grades: staff see the course's outcomes, a student sees their own
create policy "members see the outcomes they may view" on public.month_outcomes
    for select
    to authenticated
    using (public.has_permission('view_sheet', course_id, member_id));

-- --- refresh_month_outcome: compute one student's outcome for one closed month and store it ---
-- Internal: called by close_month and correct_grade, never by the app.
create or replace function public.refresh_month_outcome(p_course_id uuid, p_month date, p_member_id uuid)
    returns void
    language plpgsql
    security definer
    set search_path to ''
    as $$
declare
    v_total numeric(4,1);
begin
    -- CONTEXT's weighted total: sum(score × weight) / sum(weight) over graded lessons only.
    -- No graded lesson: both sums are null, so the total is null.
    select round(sum(g.score * l.weight) / sum(l.weight), 1) into v_total
    from public.grades g
    join public.lessons l on l.id = g.lesson_id
    where g.course_id = p_course_id
      and g.member_id = p_member_id
      and l.lesson_date >= p_month
      and l.lesson_date < p_month + interval '1 month';

    insert into public.month_outcomes (tenant_id, course_id, month, member_id, total, min_score)
    select c.tenant_id, c.id, p_month, p_member_id, v_total,
           -- the copied bands cover 0-100 exactly once, so this finds one band (null total: none)
           (select b.min_score from public.closed_month_bands b
            where b.course_id = p_course_id and b.month = p_month
              and round(v_total) between b.min_score and b.max_score)
    from public.courses c
    where c.id = p_course_id
    on conflict (course_id, month, member_id) do update
        set total = excluded.total, min_score = excluded.min_score, updated_at = now();
end;
$$;

revoke execute on function public.refresh_month_outcome(uuid, date, uuid) from public, anon, authenticated;

-- --- close_month: the head's "Close month" ---
-- One transaction: the month is marked closed (which freezes its lessons and grades), its bands
-- are copied, and every active student's outcome is stored. Either all of it happens or none.
-- p_month is the month's first day (2026-10-01). A month is never reopened.
create or replace function public.close_month(p_course_id uuid, p_month date)
    returns void
    language plpgsql
    security definer
    set search_path to ''
    as $$
declare
    v_member_id uuid;
begin
    if not public.has_permission('close_month', p_course_id) then
        raise exception 'forbidden' using errcode = '42501';
    end if;

    if public.is_month_closed(p_course_id, p_month) then
        raise exception 'this month is already closed' using errcode = '23505';
    end if;

    -- Closing a month that hasn't started is always a mistake: its lessons would freeze empty
    if p_month > date_trunc('month', current_date) then
        raise exception 'a month that has not started cannot be closed' using errcode = '23514';
    end if;

    -- Not the first day of a month: closed_months_first_day raises 23514
    insert into public.closed_months (tenant_id, course_id, month, closed_by)
    select c.tenant_id, c.id, p_month, auth.uid() from public.courses c where c.id = p_course_id;

    insert into public.closed_month_bands (tenant_id, course_id, month, min_score, max_score, kind, label)
    select t.tenant_id, t.course_id, p_month, t.min_score, t.max_score, t.kind, t.label
    from public.threshold_rules t
    where t.course_id = p_course_id;

    -- Active students only, the same rule save_grades uses: removed people and staff get no outcome
    for v_member_id in
        select cm.member_id
        from public.course_members cm
        join public.school_members m on m.id = cm.member_id
        join public.roles r on r.id = m.role_id
        where cm.course_id = p_course_id
          and cm.removed_at is null
          and m.removed_at is null
          and r.kind = 'student'
    loop
        perform public.refresh_month_outcome(p_course_id, p_month, v_member_id);
    end loop;
end;
$$;

revoke execute on function public.close_month(uuid, date) from public, anon;
grant execute on function public.close_month(uuid, date) to authenticated;

-- --- correct_grade, now with the outcome recalculation (CONTEXT: corrections after close) ---
-- Unchanged up to the write; then the student's outcome for that month is recalculated against
-- the month's own bands, if they have an outcome (a student enrolled after the close has none,
-- and doesn't get one). The "your result was updated" email comes with the email work.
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

    v_month := date_trunc('month', v_lesson.lesson_date)::date;
    if exists (
        select 1 from public.month_outcomes o
        where o.course_id = v_lesson.course_id and o.month = v_month and o.member_id = p_member_id
    ) then
        perform public.refresh_month_outcome(v_lesson.course_id, v_month, p_member_id);
    end if;
end;
$$;
