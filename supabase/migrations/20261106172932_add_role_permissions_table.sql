create table public.role_permissions(
    tenant_id uuid not null references public.tenants (id) on delete cascade,
    role_id integer not null references public.roles (id),
    action text not null,
    scope text not null,

    primary key (tenant_id, role_id, action),
    foreign key (action, scope) references public.action_scopes(action, scope)
);

alter table public.role_permissions enable row level security;
revoke all on public.role_permissions from public, anon, authenticated;
grant select on public.role_permissions to authenticated;
grant update(scope) on public.role_permissions to authenticated;

create policy "tenant members read the permissions" on public.role_permissions
    for select
    to authenticated
    using (
        exists ( 
            select 1 from public.school_members m
            where m.tenant_id = public.role_permissions.tenant_id and m.user_id = (select auth.uid()) and m.removed_at is null
        )
    );

create policy "school head can update the permissions" on public.role_permissions
    for update
    to authenticated
    using ((select public.is_school_head(tenant_id)))
    with check ((select public.is_school_head(tenant_id)));


-------------------------------

create or replace function public.check_permission_ceiling()
    returns trigger 
    language plpgsql 
    security definer 
    set search_path to '' 
    as $$
    declare
        v_kind      text;      -- the role's kind: head / staff / student
        v_new_rank  smallint;  -- rank of new.scope
        v_max_rank  smallint;  -- rank of the ceiling's max_scope
    begin
        -- 0. re-saving the same scope is always fine (a ceiling may have been lowered since)
        if tg_op = 'UPDATE' and new.scope = old.scope then return new; end if;

        -- 1. v_kind  ← roles.kind where roles.id = new.role_id
        select kind into v_kind
        from public.roles  
        where id = new.role_id;

        -- 2. if v_kind = 'head' → raise exception '…' using errcode = '42501';
        if v_kind = 'head' then
            raise exception 'head teacher permissions are fixed and not stored in the matrix' using errcode = '42501';
        end if;

        -- 3. v_new_rank ← scopes.rank where id = new.scope
        select rank into v_new_rank
        from public.scopes
        where id = new.scope;

        -- 4. v_max_rank ← rank of the ceiling 
        select s.rank into v_max_rank
        from public.permission_ceilings c
        join public.scopes s on s.id = c.max_scope
        where c.role_kind = v_kind and c.action = new.action;
        
        v_max_rank := coalesce(v_max_rank, 0); -- if a new action is added without ceiling, v_max_rank stays null. incoming scope (like 3 - tenant) is not higher than null -> not true, so the check would pass, coalesce
       
        -- 5. if v_new_rank > v_max_rank → raise exception '…' using errcode = '23514' (check violation);
        if v_new_rank > v_max_rank then
            raise exception 'New scope exceeds the permission ceiling' using errcode = '23514'; 
        end if;
    return new;
end; $$;

revoke execute on function public.check_permission_ceiling() from public, anon, authenticated;

create trigger role_permissions_check_ceiling
    before insert or update of scope on public.role_permissions
    for each row
    execute function public.check_permission_ceiling();

-- after school is accepted and added to tenants, the default permissions are created for it.

create or replace function public.create_default_permissions()
    returns trigger language plpgsql security definer set search_path to '' as $$
begin
    insert into public.role_permissions (tenant_id, role_id, action, scope)
    select new.id, r.id, a.id,
        case
            when r.id = 2 and a.id in ('view_sheet', 'edit_grades', 'manage_lessons') then 'assigned_courses'
            when r.id = 3 and a.id = 'view_sheet' then 'own'
            else 'none'
        end
    from public.roles r
    cross join public.actions a
    where r.id in (2, 3);          -- TA and Student; the head has no cells
    return new;
end; $$;

revoke execute on function public.create_default_permissions() from public, anon, authenticated;

create trigger tenants_create_default_permissions
    after insert on public.tenants
    for each row execute function public.create_default_permissions();
