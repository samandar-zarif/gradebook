create table public.invites(
    member_id uuid primary key references public.school_members (id) on delete cascade,
    token_hash text not null unique,
    expires_at timestamptz not null default now() + interval '7 days'
);

alter table public.invites enable row level security;
revoke all on public.invites from public, anon, authenticated;