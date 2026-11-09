-- Every course action needs view_sheet on that course.
--
-- Found by hand: a TA with edit_grades = assigned_courses but view_sheet = none could save grades
-- (save_grades checks edit_grades only) that RLS then hid from them. Editing, closing, correcting
-- or managing a course you can't see makes no sense, so has_permission now answers false for any
-- other action unless the caller may also view that course's sheet (with the same owner, so a
-- student's own-scope history still works). One rule here covers every RPC and policy at once.
-- Unchanged otherwise: steps 1-6 are as before; only step 7 is new.
create or replace function public.has_permission(
    p_action          text,
    p_course_id       uuid,
    p_owner_member_id uuid default null
)
    returns boolean
    language plpgsql
    stable
    security definer
    set search_path to ''
    as $$
declare
    v_tenant_id uuid;
    v_archived  boolean;
    v_member_id uuid;      -- the caller's membership in the course's school
    v_role_id   integer;
    v_kind      text;
    v_rank      smallint;  -- effective scope: least(matrix, ceiling)
begin
    -- 1. The course decides the school
    select 
        course.tenant_id, 
        (course.archived_at is not null) 
    into 
        v_tenant_id, 
        v_archived -- here even if archived_at is a timestamp, 'is not null' checks if it's null or not, so a boolean is returned
    from public.courses course
    where course.id = p_course_id;

    if v_tenant_id is null then return false; end if;

    -- 2. The caller's active membership in that school
    select 
        member.id, 
        member.role_id, 
        platform_role.kind 
    into 
        v_member_id, 
        v_role_id, v_kind
    from public.school_members member
    join public.roles platform_role 
    on platform_role.id = member.role_id
    where member.tenant_id = v_tenant_id
      and member.user_id = auth.uid()
      and member.removed_at is null; -- not removed

    if v_member_id is null then return false; end if;

    -- 3. An archived course is read-only history, for everyone
    --    (an unknown action counts as not read-only, so it is denied too)
    if v_archived and not coalesce((select a.is_read_only from public.actions a where a.id = p_action), false) then
        return false;
    end if;

    -- 4. The head can do everything in their school
    if v_kind = 'head' then return true; end if;

    -- 5. Effective rank = least(matrix cell, ceiling). A missing cell or ceiling counts as none (0).
    --    coalesce is required: least() ignores nulls, so least(null, 2) would be 2 (fail open).
    select least(
        coalesce((select matrix_scope.rank
                  from public.role_permissions rp -- the matrix
                  join public.scopes matrix_scope on matrix_scope.id = rp.scope
                  where rp.tenant_id = v_tenant_id and rp.role_id = v_role_id and rp.action = p_action), 0),
        coalesce((select ceiling_scope.rank
                  from public.permission_ceilings pc -- the ceiling
                  join public.scopes ceiling_scope on ceiling_scope.id = pc.max_scope
                  where pc.role_kind = v_kind and pc.action = p_action), 0)
    ) into v_rank;

    -- 6. Scopes nest: a wider scope includes the narrower ones
    if not (v_rank >= 3                                            -- tenant: any course in the school
        or (v_rank >= 2 and exists (                              -- assigned_courses: an active link
                select 1 from public.course_members cm
                where cm.course_id = p_course_id
                  and cm.member_id = v_member_id
                  and cm.removed_at is null))
        or (v_rank >= 1 and coalesce(p_owner_member_id = v_member_id, false))) -- own: the row is the caller's
        -- (without coalesce a null owner makes the whole answer NULL, and "if not has_permission(...)" never fires)
    then
        return false;
    end if;

    -- 7. Every other action needs the sheet too, for the same course and owner
    return p_action = 'view_sheet' or public.has_permission('view_sheet', p_course_id, p_owner_member_id);
end;
$$;
