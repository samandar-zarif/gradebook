create or replace function public.start_review(p_application_id uuid)
    returns void
    language plpgsql
    security definer
    set search_path to ''
    as $$
    begin

    if not public.is_platform_admin()
    then raise exception 'forbidden' using errcode = '42501';
    end if;

    update public.school_applications
    set status = 'in_review',
        reviewed_by = auth.uid(),
        reviewed_at = now()
    where id = p_application_id and status = 'pending';
    -- if no rows were updated, then either the application doesn't exist or it is not in pending status
    if not found then raise exception 'application not found or not in pending status' using errcode = 'P0002';
    end if;
    end;
    $$;

revoke execute on function public.start_review(uuid) from public, anon;
grant execute on function public.start_review(uuid) to authenticated;