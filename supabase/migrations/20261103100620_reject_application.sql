-- Submitted applications are locked (status pending) until a platform admin decides.
-- Rejecting unlocks them: the applicant edits and the resubmit trigger sets them back to pending.
create or replace function public.reject_application(p_application_id uuid, p_reason text)
    returns void
    language plpgsql
    security definer
    set search_path to ''
    as $$
    begin

    if not public.is_platform_admin()
    then raise exception 'forbidden' using errcode = '42501';
    end if;

    -- an empty or too long reason is rejected by the table's check (23514)
    update public.school_applications
    set status = 'rejected',
        rejection_reason = p_reason,
        reviewed_by = auth.uid(),
        reviewed_at = now()
    where id = p_application_id and status = 'pending';

    -- no row updated: the application doesn't exist or was already decided
    if not found then raise exception 'application not found or not pending' using errcode = 'P0002';
    end if;
    end;
    $$;

revoke execute on function public.reject_application(uuid, text) from public, anon;
grant execute on function public.reject_application(uuid, text) to authenticated;
