create table public.tenants(
    id        uuid primary key default gen_random_uuid(),
    name      text not null check (char_length(trim(name)) between 2 and 80),
    website    text not null check (website ~* '^https?://' and char_length(website) <= 255),
    created_at timestamptz not null default now()
);

alter table public.tenants enable row level security;

-- Created only by approve_application (security definer). Read policies are added
-- with school_members (members read teir school) and platform_admins table (admins read all).
revoke all on public.tenants from public, anon, authenticated;
grant select on public.tenants to authenticated;

