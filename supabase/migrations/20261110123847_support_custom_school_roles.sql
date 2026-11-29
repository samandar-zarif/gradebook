-- Custom roles per school (e.g. Test School's "Senior TA").
--
-- roles already allowed a tenant_id (a school's own staff or student role), and has_permission
-- already works by role id and role kind, so a custom role is checked like any other. Three things
-- were missing:
--   1. members couldn't read their school's own roles (only the platform's three)
--   2. a new custom role had no matrix row, so every action was none and the matrix had no cells
--   3. nothing stopped a member, or a matrix row, from using ANOTHER school's custom role
-- Creating roles from the app is not here yet: for now the seed (secret key) adds them.


-- --- 1. Members read their own school's roles ----------------------------------------------
-- The platform roles stay readable by everyone (earlier policy). is_school_member is a definer
-- helper, so this policy doesn't recurse through school_members' own policies.
create policy "members read their school's own roles" on public.roles
    for select
    to authenticated
    using (tenant_id is not null and public.is_school_member(tenant_id));


-- --- 2. A new custom role starts as a copy of its kind's platform role ---------------------
-- A school's new staff role starts with the school's current TA permissions, a new student role
-- with its Student permissions; the head then widens or narrows it in the matrix. Copying keeps
-- the new role inside what the school already allows that kind, and every inserted row still
-- goes through the ceiling trigger.
create or replace function public.create_custom_role_permissions()
    returns trigger
    language plpgsql
    security definer
    set search_path to ''
    as $$
begin
    if new.tenant_id is null then return new; end if;  -- platform roles: created with each school

    insert into public.role_permissions (tenant_id, role_id, action, scope)
    select new.tenant_id, new.id, rp.action, rp.scope
    from public.role_permissions rp
    where rp.tenant_id = new.tenant_id
      and rp.role_id = case new.kind when 'staff' then 2 else 3 end;  -- TA, Student
    return new;
end;
$$;

revoke execute on function public.create_custom_role_permissions() from public, anon, authenticated;

create trigger roles_create_custom_role_permissions
    after insert on public.roles
    for each row execute function public.create_custom_role_permissions();


-- --- 3. A school's custom role stays in that school -----------------------------------------
-- A member of Test School with Bilim's "Senior TA" would get Bilim's matrix row, and a matrix row
-- for another school's role would be meaningless. Both tables keep role_id as a plain foreign
-- key (platform roles have no tenant), so this trigger checks the pair instead.
create or replace function public.check_role_belongs_to_school()
    returns trigger
    language plpgsql
    security definer
    set search_path to ''
    as $$
begin
    if not exists (
        select 1 from public.roles r
        where r.id = new.role_id and (r.tenant_id is null or r.tenant_id = new.tenant_id)
    ) then
        raise exception 'this role belongs to another school' using errcode = '23514';
    end if;
    return new;
end;
$$;

revoke execute on function public.check_role_belongs_to_school() from public, anon, authenticated;

create trigger school_members_check_role_school
    before insert or update of role_id, tenant_id on public.school_members
    for each row execute function public.check_role_belongs_to_school();

create trigger role_permissions_check_role_school
    before insert or update of role_id, tenant_id on public.role_permissions
    for each row execute function public.check_role_belongs_to_school();
