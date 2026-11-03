create table public.school_applications (
    id           uuid primary key default gen_random_uuid(),
    applicant_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    school_name  text not null check (char_length(trim(school_name)) between 2 and 80),
    website      text not null check (website ~* '^https?://' and char_length(website) <= 255),
    size         text not null check (size in('1-50', '51-200', '201-1000', '1000+')),
    courses      text not null check (char_length(trim(courses)) between 20 and 500),
    notes        text check (char_length(trim(notes)) <= 1000),
    status       text not null check (status in ('pending', 'in_review', 'approved', 'rejected')) default 'pending',
    rejection_reason text check (char_length(trim(rejection_reason)) between 1 and 500),
    reviewed_by  uuid references auth.users (id) on delete set null,
    reviewed_at  timestamptz,
    tenant_id    uuid references public.tenants (id) on delete restrict,
    created_at   timestamptz not null default now(),

    check (status <> 'rejected' or rejection_reason is not null),
    -- tenant is required if status is approved
    check (status <> 'approved' or tenant_id is not null)
);

-- one open application per applicant
create unique index school_applications_one_open_per_applicant_idx on public.school_applications (applicant_id) where status <> 'approved';

revoke all on public.school_applications from public, anon, authenticated;
grant select on public.school_applications to authenticated;
grant update (school_name, website, size, courses, notes) on public.school_applications to authenticated;
grant insert (school_name, website, size, courses, notes) on public.school_applications to authenticated;

alter table public.school_applications enable row level security;

-- insert your own only
create policy "insert own application" on public.school_applications
    for insert to authenticated
    with check (applicant_id = (select auth.uid()));

-- read only your own application
create policy "read own application" on public.school_applications
    for select to authenticated
    using (applicant_id = (select auth.uid()));

-- platform admins can read all applications
create policy "platform admins read all applications" on public.school_applications
    for select to authenticated
    using ((select public.is_platform_admin()));

create policy "update own application" on public.school_applications
    for update to authenticated
    using (applicant_id = (select auth.uid()) and status in ('pending', 'rejected'))
    with check (applicant_id = (select auth.uid()));


