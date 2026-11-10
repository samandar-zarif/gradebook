-- Raise the staff ceiling to 'tenant' (Whole school) for three actions, so a school can make an
-- office role such as a Coordinator or Registrar that works across every course, including
-- courses the person isn't enrolled in.
--
--   view_sheet      read every course's sheet (a coordinator checks all cohorts)
--   view_audit_log  read every course's grade history (compliance, appeals)
--   close_month     close any course's month (a registrar closes all at month end)
--
-- Only the ceiling changes. Nothing is granted: every school's matrix keeps the scopes it has,
-- and a staff role gets Whole school only when the head chooses it (save_role_permissions).
-- Courses, lessons, grades and history are already filtered by has_permission, which takes
-- least(matrix, ceiling) and allows 'tenant' (rank 3) on any course of the school, so no
-- function or policy changes.
--
-- Still capped at assigned_courses: edit_grades, correct_closed_grades, the student actions,
-- edit_thresholds and manage_lessons. manage_roles stays 'none' (staff editing roles could
-- raise their own access).
--
-- The step-7 rule still applies: close_month and view_audit_log on a course also need
-- view_sheet on it, so they reach the whole school only alongside view_sheet = tenant.
update public.permission_ceilings
set max_scope = 'tenant'
where role_kind = 'staff'
  and action in ('view_sheet', 'view_audit_log', 'close_month');
