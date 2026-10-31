create table public.platform_admins (
    id uuid primary key references auth.users (id) on delete cascade,
    granted_at timestamptz not null default now(),
    granted_by uuid references auth.users (id) on delete set null
);

alter table public.platform_admins enable row level security;
revoke all on public.platform_admins from public, anon, authenticated;

-- Definer: callers have no rights on platform_admins; this answers only "am I one?".
create or replace function public.is_platform_admin()
    returns boolean
    language plpgsql
    stable
    security definer 
    set search_path to ''
    as $$
    begin
        return exists (select 1 from public.platform_admins where id = auth.uid());
    end;
    $$;

revoke execute on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

create policy "platform admins read all tenants" on public.tenants
    for select to authenticated
    using ((select public.is_platform_admin()));