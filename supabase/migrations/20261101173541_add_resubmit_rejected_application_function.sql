create function public.resubmit_rejected_application()
    returns trigger
    language plpgsql
    set search_path to ''
    as $$
    begin
        new.status := 'pending';
        new.rejection_reason := null;
        new.reviewed_by := null;
        new.reviewed_at := null;
    return new;
    end;
    $$;

create trigger school_applications_resubmit
    before update of school_name, website, size, courses, notes
    on public.school_applications
    for each row
    when (old.status = 'rejected')
    execute function public.resubmit_rejected_application();