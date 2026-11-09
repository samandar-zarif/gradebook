-- threshold_rules: a course's score bands. At month close, each student's weighted total (rounded
-- to a whole number) falls into exactly one band, and that band's kind and label become their
-- outcome for the month.
--
-- kind is what the band means: gift, none (no outcome), warning or penalty. label is what the
-- student is told ("Course merch + 1:1 mentoring session"); empty means the kind's name is enough.
--
-- The bands of one course cover 0-100 exactly once: no gaps (a total with no outcome) and no
-- overlaps (a total with two). That is a rule about the whole set, not one row, so the app never
-- writes rows directly: it replaces the whole set through replace_threshold_rules, which checks it.
--
-- Editing bands never changes a closed month: close_month snapshots each outcome's kind and label,
-- so a closed month keeps the bands it was closed with.
create table public.threshold_rules (
    tenant_id uuid not null,
    course_id uuid not null,
    min_score smallint not null check (min_score between 0 and 100),
    max_score smallint not null check (max_score between 0 and 100),
    kind      text not null check (kind in ('gift', 'none', 'warning', 'penalty')),
    label     text not null default '' check (label = trim(label) and char_length(label) <= 80),

    primary key (course_id, min_score), -- a band starts where no other band starts
    constraint threshold_rules_min_not_above_max check (min_score <= max_score),
    foreign key (tenant_id, course_id) references public.courses (tenant_id, id) on delete cascade
);

alter table public.threshold_rules enable row level security;
revoke all on public.threshold_rules from public, anon, authenticated;
grant select on public.threshold_rules to authenticated;

-- Staff who see the course's sheet see its bands. Students don't: has_permission without an
-- owner is false for the own scope, so a student sees only their outcome, never the bands.
create policy "staff see the bands of courses they may view" on public.threshold_rules
    for select
    to authenticated
    using (public.has_permission('view_sheet', course_id));

-- --- Every new course starts with the default bands ---
-- Same ranges as the app's defaults. Labels are left empty: what the gift or penalty is, is the
-- school's decision.
create or replace function public.create_default_threshold_rules()
    returns trigger
    language plpgsql
    security definer
    set search_path to ''
    as $$
begin
    insert into public.threshold_rules (tenant_id, course_id, min_score, max_score, kind) values
        (new.tenant_id, new.id, 90, 100, 'gift'),
        (new.tenant_id, new.id, 70,  89, 'none'),
        (new.tenant_id, new.id, 50,  69, 'warning'),
        (new.tenant_id, new.id,  0,  49, 'penalty');
    return null; -- after trigger: the return value is ignored
end;
$$;

revoke execute on function public.create_default_threshold_rules() from public, anon, authenticated;

create trigger courses_create_default_threshold_rules
    after insert on public.courses
    for each row execute function public.create_default_threshold_rules();

-- --- replace_threshold_rules: the Thresholds page's save ---
-- p_bands: a JSON array of {"kind": …, "min": 0-100, "max": 0-100, "label": "…"}, the whole set.
-- One call is one transaction: if the new set is invalid, the old one stays.
create or replace function public.replace_threshold_rules(p_course_id uuid, p_bands jsonb)
    returns void
    language plpgsql
    security definer
    set search_path to ''
    as $$
declare
    v_tenant_id uuid;
begin
    if not public.has_permission('edit_thresholds', p_course_id) then
        raise exception 'forbidden' using errcode = '42501';
    end if;

    select c.tenant_id into v_tenant_id from public.courses c where c.id = p_course_id;

    delete from public.threshold_rules t where t.course_id = p_course_id;

    -- Row rules (kind, 0-100, min <= max, label) are the table's checks: a bad band raises 23514.
    -- A fractional score raises 22P02, like save_grades.
    insert into public.threshold_rules (tenant_id, course_id, min_score, max_score, kind, label)
    select v_tenant_id, p_course_id,
           (b ->> 'min')::smallint, (b ->> 'max')::smallint,
           b ->> 'kind', coalesce(trim(b ->> 'label'), '')
    from jsonb_array_elements(p_bands) b;

    -- The set rule: every whole score 0-100 falls into exactly one band
    if exists (
        select 1
        from generate_series(0, 100) s
        where (select count(*) from public.threshold_rules t
               where t.course_id = p_course_id and s between t.min_score and t.max_score) <> 1
    ) then
        raise exception 'bands must cover 0-100 exactly once' using errcode = '23514';
    end if;
end;
$$;

revoke execute on function public.replace_threshold_rules(uuid, jsonb) from public, anon;
grant execute on function public.replace_threshold_rules(uuid, jsonb) to authenticated;
