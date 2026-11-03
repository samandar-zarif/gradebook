-- Approving creates the school and makes the applicant its head teacher, all in one transaction:
-- if any step fails, nothing is kept.
create or replace function public.approve_application(p_application_id uuid)
    returns uuid -- the new tenant's id
    language plpgsql
    security definer
    set search_path to ''
    as $$
    declare
        v_application public.school_applications; -- the row to approve, locked for update
        v_tenant_id   uuid; 
    begin

    if not public.is_platform_admin()
    then raise exception 'forbidden' using errcode = '42501';
    end if;

    -- lock the row, so two admins approving at the same moment can't create two schools
    select * into v_application
    from public.school_applications
    where id = p_application_id and status = 'pending'
    for update;

    if not found then raise exception 'application not found or not pending' using errcode = 'P0002';
    end if;

    -- create the new tenant
    insert into public.tenants (name, website)
    values (trim(v_application.school_name), v_application.website)
    returning id into v_tenant_id;

    -- the head's school record: name from the profile, email from the login.
    -- A profile without a name fails school_members' not null check (23502) and undoes the tenant too.
    insert into public.school_members (tenant_id, role_id, user_id, email, first_name, last_name)
    select v_tenant_id, 1, u.id, lower(trim(u.email)), p.first_name, p.last_name -- 1 is the role id of the head teacher
    from auth.users u
    join public.profiles p on p.id = u.id
    where u.id = v_application.applicant_id;

    update public.school_applications
    set status = 'approved',
        tenant_id = v_tenant_id,
        reviewed_by = auth.uid(),
        reviewed_at = now()
    where id = p_application_id;

    return v_tenant_id;
    end;
    $$;

revoke execute on function public.approve_application(uuid) from public, anon;
grant execute on function public.approve_application(uuid) to authenticated;
