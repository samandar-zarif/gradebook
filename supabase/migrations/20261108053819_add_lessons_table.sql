-- One column of a course's grading sheet. The header number ("L23") is not stored: it is the
-- lesson's position when sorted by (lesson_date, created_at), so it can never go out of date.
create table public.lessons (
    id          uuid primary key default gen_random_uuid(),
    tenant_id   uuid not null,
    course_id   uuid not null,
    lesson_date date not null,     -- decides which month the lesson belongs to
    topic       text check (topic = trim(topic) and char_length(topic) between 1 and 120), -- optional
    -- ×0.5 … ×5 in steps of 0.5. numeric, not real/float: 0.5 is stored exactly, so totals never drift.
    weight      numeric(2, 1) not null default 1
                constraint lessons_weight_in_halves check (weight between 0.5 and 5 and weight * 2 = trunc(weight * 2)),
    created_at  timestamptz not null default now(), -- keeps two lessons on one date in the order added

    foreign key (tenant_id, course_id) references public.courses (tenant_id, id) on delete cascade,
    unique (course_id, id) -- target for grades: a grade's lesson must belong to the grade's course
);

-- The sheet loads a course's lessons in column order
create index lessons_course_date_idx on public.lessons (course_id, lesson_date, created_at);

alter table public.lessons enable row level security;
revoke all on public.lessons from public, anon, authenticated;

-- Everyone who sees the course sees its columns (a student needs them for their own grades)
grant select on public.lessons to authenticated;

create policy "members see the lessons of courses they see" on public.lessons
    for select
    to authenticated
    using (public.has_permission('view_sheet', course_id) or public.is_course_member(course_id));

-- manage_lessons: add, edit (date, topic, weight) and delete. tenant_id is sent by the client,
-- but the composite foreign key rejects any value other than the course's own school.
grant insert (tenant_id, course_id, lesson_date, topic, weight) on public.lessons to authenticated;
grant update (lesson_date, topic, weight) on public.lessons to authenticated;
grant delete on public.lessons to authenticated;

create policy "manage_lessons can add lessons" on public.lessons
    for insert
    to authenticated
    with check (public.has_permission('manage_lessons', course_id));

create policy "manage_lessons can edit lessons" on public.lessons
    for update
    to authenticated
    using (public.has_permission('manage_lessons', course_id))
    with check (public.has_permission('manage_lessons', course_id));

create policy "manage_lessons can delete lessons" on public.lessons
    for delete
    to authenticated
    using (public.has_permission('manage_lessons', course_id));
