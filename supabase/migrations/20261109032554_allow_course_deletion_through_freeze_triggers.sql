-- Deleting a course (or a whole school) cascades to its lessons and grades. The closed-month
-- freeze triggers refused those cascaded deletes ("belongs to a closed month"), so a course with
-- any closed month could never be deleted. When the course itself is gone, there is nothing left
-- to protect: both triggers now let a delete through in that case. Everything else is unchanged.

create or replace function public.protect_closed_month_lessons()
    returns trigger
    language plpgsql
    security definer
    set search_path to ''
    as $$
begin
    -- The course is being deleted: its lessons go with it
    if tg_op = 'DELETE' and not exists (select 1 from public.courses c where c.id = old.course_id) then
        return old;
    end if;

    -- The lesson's current month (update, delete) must be open
    if tg_op in ('UPDATE', 'DELETE') and public.is_month_closed(old.course_id, old.lesson_date) then
        raise exception 'this lesson belongs to a closed month' using errcode = '23514';
    end if;

    -- The month it is added to or moved into (insert, update) must be open
    if tg_op in ('INSERT', 'UPDATE') and public.is_month_closed(new.course_id, new.lesson_date) then
        raise exception 'lessons cannot be added to or moved into a closed month' using errcode = '23514';
    end if;

    if tg_op = 'DELETE' then return old; end if;
    return new;
end;
$$;

create or replace function public.protect_closed_month_grades()
    returns trigger
    language plpgsql
    security definer
    set search_path to ''
    as $$
declare
    v_row public.grades := case when tg_op = 'DELETE' then old else new end;
begin
    -- The course is being deleted: its grades go with it
    if tg_op = 'DELETE' and not exists (select 1 from public.courses c where c.id = old.course_id) then
        return old;
    end if;

    if public.is_month_closed(
           v_row.course_id,
           (select l.lesson_date from public.lessons l where l.id = v_row.lesson_id))
       and coalesce(current_setting('app.correction_reason', true), '') = '' then
        raise exception 'grades of a closed month change only through a correction with a reason'
            using errcode = '23514';
    end if;

    if tg_op = 'DELETE' then return old; end if;
    return new;
end;
$$;
