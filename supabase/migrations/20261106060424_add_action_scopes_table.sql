create table public.action_scopes(
    action text not null references public.actions (id),
    scope  text not null references public.scopes (id),

    primary key (action, scope)
);

alter table public.action_scopes enable row level security;
revoke all on public.action_scopes from public, anon, authenticated;
grant select on public.action_scopes to authenticated;

create policy "authenticated users can read action scopes" on public.action_scopes
    for select 
    to authenticated
    using (true);

insert into public.action_scopes (action, scope) 
select a.id, s.id
from public.actions a
cross join public.scopes s
where (s.id <> 'own' or a.id in ('view_sheet', 'view_audit_log'))
    and (a.id <> 'manage_roles' or s.id in ('none', 'tenant'));

alter table public.permission_ceilings
    add constraint permission_ceilings_action_scope_fkey
    foreign key (action, max_scope) references public.action_scopes(action, scope);