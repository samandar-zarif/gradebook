create table public.courses (
    id          uuid primary key default gen_random_uuid(),
    tenant_id   uuid not null references public.tenants (id) on delete cascade,
    name        text not null check (name = trim(name) and char_length(name) between 2 and 80),
    starts_on   date not null,
    ends_on     date not null,
    archived_at timestamptz, -- set when the course ends: read-only history, still visible to its members
    created_at  timestamptz not null default now(),

    constraint courses_ends_after_start check (ends_on >= starts_on),
    unique (tenant_id, id) -- target for composite foreign keys that must stay inside one school
);

-- One name per school, case-insensitive ("Cohort 7" and "cohort 7" clash). Archived courses keep
-- their name, so restoring one can never collide with a newer course.
create unique index courses_tenant_name_idx on public.courses (tenant_id, lower(name));

-- RLS on with no grants yet: clients see nothing until has_permission and the policies exist.
alter table public.courses enable row level security;
revoke all on public.courses from public, anon, authenticated;
