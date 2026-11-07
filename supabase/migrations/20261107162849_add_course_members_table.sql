-- Target for composite foreign keys that must stay inside one school
alter table public.school_members add unique (tenant_id, id);

-- Who is on which course: staffing for a TA, enrolment for a student.
create table public.course_members (
    tenant_id  uuid not null,
    course_id  uuid not null,
    member_id  uuid not null,
    removed_at timestamptz, -- the × on a course chip; the row stays for the student's grade history
    created_at timestamptz not null default now(),

    primary key (course_id, member_id),
    -- Both keys carry tenant_id, so a course and a member from different schools can never be linked
    foreign key (tenant_id, course_id) references public.courses (tenant_id, id) on delete cascade,
    foreign key (tenant_id, member_id) references public.school_members (tenant_id, id) on delete cascade
);

-- "Which courses is this member on?" (the primary key already covers lookups by course)
create index course_members_member_id_idx on public.course_members (member_id);

-- RLS on with no grants yet: clients see nothing until has_permission and the policies exist.
alter table public.course_members enable row level security;
revoke all on public.course_members from public, anon, authenticated;
