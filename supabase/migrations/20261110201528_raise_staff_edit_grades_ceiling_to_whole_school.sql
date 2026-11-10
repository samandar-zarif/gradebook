-- Raise the staff ceiling for edit_grades to 'tenant' (Whole school), so a school can make a role
-- that grades any course: a Senior TA who covers for absent teachers, a substitute pool.
--
-- As with 20261110192554 (view_sheet, view_audit_log, close_month), only the ceiling moves: no
-- school's matrix changes, and a staff role gets it only when the head chooses it.
-- save_grades already checks has_permission('edit_grades', course, author) per cell, which allows
-- 'tenant' on any course of the school, so no function or policy changes.
--
-- edit_grades still needs view_sheet on the course (step 7), so Whole school editing needs
-- view_sheet at Whole school too. correct_closed_grades stays at assigned_courses: a closed
-- month is the course team's to correct.
update public.permission_ceilings
set max_scope = 'tenant'
where role_kind = 'staff'
  and action = 'edit_grades';
