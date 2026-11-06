create table public.actions(
    id     text primary key, -- stable code for reference in the permission matrix and ceilings
    label  text not null unique check (char_length(trim(label)) between 2 and 100) -- display name
);

alter table public.actions enable row level security;
revoke all on public.actions from public, anon, authenticated;
grant select on public.actions to authenticated;

create policy "authenticated users can read actions" on public.actions
    for select 
    to authenticated
    using (true);

insert into public.actions (id, label) values
    ('view_sheet',            'View sheet'),
    ('edit_grades',           'Edit grades'),
    ('correct_closed_grades', 'Correct closed grades'),
    ('invite_students',       'Invite students'),
    ('edit_students',         'Edit students'),
    ('remove_students',       'Remove students'),
    ('edit_thresholds',       'Edit thresholds'),
    ('close_month',           'Close month'),
    ('manage_lessons',        'Manage lessons'),
    ('view_audit_log',        'View audit log'),
    ('manage_roles',          'Manage roles');

create table public.permission_ceilings(
    role_kind text not null check (role_kind in ('staff', 'student')),
    action text not null references public.actions (id),
    max_scope text not null references public.scopes (id),

    primary key (role_kind, action)
);

alter table public.permission_ceilings enable row level security;

revoke all on public.permission_ceilings from public, anon, authenticated;
grant select on public.permission_ceilings to authenticated;

create policy "authenticated users can read permission ceilings" on public.permission_ceilings
    for select 
    to authenticated
    using (true);

grant update (max_scope) on public.permission_ceilings to authenticated;

create policy "platform admins can update permission ceilings" on public.permission_ceilings
    for update 
    to authenticated
    using ((select public.is_platform_admin()))
    with check ((select public.is_platform_admin())); 

-- staff: up to their assigned courses, never the matrix itself
insert into public.permission_ceilings(role_kind, action, max_scope)
select 'staff', id, case when id = 'manage_roles' then 'none' else 'assigned_courses' end
from public.actions;

-- students: their own sheet only ("own data only" for the MVP).
insert into public.permission_ceilings(role_kind, action, max_scope)
select 'student', id, case when id = 'view_sheet' then 'own' else 'none' end
from public.actions;
