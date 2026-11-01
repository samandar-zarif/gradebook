create table public.school_members (
    id          uuid primary key default gen_random_uuid(),
    tenant_id   uuid not null references public.tenants (id) on delete cascade,
    role_id     integer not null references public.roles (id),
    user_id     uuid references auth.users (id) on delete set null, -- null until the invite is accepted

    email       text not null check (email = lower(trim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    first_name  text not null check (char_length(trim(first_name)) between 1 and 50),
    last_name   text not null check (char_length(trim(last_name)) between 1 and 50),

    removed_at  timestamptz,
    created_at  timestamptz not null default now(),

    unique (tenant_id, email),
    unique (tenant_id, user_id),
    constraint head_cannot_be_removed check (role_id <> 1 or removed_at is null)
);

create unique index school_members_one_head_idx on public.school_members (tenant_id) where role_id = 1;
create index school_members_user_id_idx on public.school_members (user_id);

alter table public.school_members enable row level security;
revoke all on public.school_members from public, anon, authenticated;
grant select on public.school_members to authenticated;

create policy "users can read their own school membership" on public.school_members
    for select to authenticated
    using (user_id = (select auth.uid()));

create function public.is_school_head(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1 from public.school_members
    where tenant_id = p_tenant_id
        and user_id = (select auth.uid())
        and role_id = 1
  );
$$;
revoke execute on function public.is_school_head(uuid) from public, anon;
grant execute on function public.is_school_head(uuid) to authenticated;

-- the head can read everyone in their school, so we need to check if they are the head of THE school
create policy "head can read everyone in THEIR school" on public.school_members
    for select
    to authenticated
    using ((select public.is_school_head(tenant_id)));

-- tenants: members read their own school
create policy "members read their school" on public.tenants
    for select to authenticated
    using(
        exists (
            select 1 from public.school_members as member
            where member.tenant_id = tenants.id
                and member.user_id = (select auth.uid())
                and member.removed_at is null
        )
    );
