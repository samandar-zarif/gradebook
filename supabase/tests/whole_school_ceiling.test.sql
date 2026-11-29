begin;

select plan(12);

-- Staff can be given Whole school (tenant) on view_sheet, view_audit_log, close_month and
-- edit_grades, and on nothing else (edit_thresholds stands for the rest). Test School: the head, a TA (Jasur) on Cohort 7 only, and a student (Ali)
-- on Cohort 8 only. Cohort 8 has one lesson today, graded by the head. Every check is from
-- Jasur's side, on Cohort 8: the course he isn't on.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'head@testschool.example'),
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example'),
    ('00000000-0000-0000-0000-000000000003', 'ali@testschool.example');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 1, '00000000-0000-0000-0000-000000000001', 'head@testschool.example', 'Aziza', 'Karimova'),
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000003', 'ali@testschool.example', 'Ali', 'Karimov');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-01-01', '2099-12-31'),
    ('c0000000-0000-0000-0000-000000000008', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 8', '2026-01-01', '2099-12-31');

insert into public.course_members (tenant_id, course_id, member_id) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000002'),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000008', 'd0000000-0000-0000-0000-000000000003');

insert into public.lessons (id, tenant_id, course_id, lesson_date) values
    ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000008', current_date);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select public.save_grades('c0000000-0000-0000-0000-000000000008',
    '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 70}]');

-- --- 1. Raising the ceiling grants nothing by itself ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is(
    (select count(*)::int from public.lessons where course_id = 'c0000000-0000-0000-0000-000000000008'),
    0,
    'until the head chooses Whole school, the TA doesn''t see a course he isn''t on'
);

-- --- 2-4. The head can choose it; close_month alone isn't enough ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select lives_ok(
    $$ select public.save_role_permissions('aaaaaaaa-0000-0000-0000-000000000001', '[
         {"role_id": 2, "action": "close_month", "scope": "tenant"}
       ]') $$,
    'the head can give staff close_month at Whole school'
);

-- Without view_sheet on Cohort 8, close_month there is still refused (every course action needs view_sheet)
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select throws_ok(
    $$ select public.close_month('c0000000-0000-0000-0000-000000000008', date_trunc('month', current_date)::date) $$,
    '42501', null,
    'close_month at Whole school doesn''t reach a course the TA can''t view'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select lives_ok(
    $$ select public.save_role_permissions('aaaaaaaa-0000-0000-0000-000000000001', '[
         {"role_id": 2, "action": "view_sheet", "scope": "tenant"},
         {"role_id": 2, "action": "view_audit_log", "scope": "tenant"}
       ]') $$,
    'the head can give staff view_sheet and view_audit_log at Whole school'
);

-- --- 5-7. With Whole school, the TA works on the course he isn't on ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is(
    (select count(*)::int from public.grades where course_id = 'c0000000-0000-0000-0000-000000000008'),
    1,
    'view_sheet at Whole school reads another course''s grades'
);
select ok(
    (select count(*) from public.grade_history where course_id = 'c0000000-0000-0000-0000-000000000008') > 0,
    'view_audit_log at Whole school reads another course''s history'
);
select lives_ok(
    $$ select public.close_month('c0000000-0000-0000-0000-000000000008', date_trunc('month', current_date - interval '1 month')::date) $$,
    'close_month at Whole school closes another course''s month (last month, so today''s lesson stays open)'
);

-- --- 8-10. Seeing isn't editing; edit_grades at Whole school is ---
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000008',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 10}]') $$,
    '42501', null,
    'seeing a course isn''t editing it: with edit_grades at assigned_courses, the TA can''t change its grades'
);
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select lives_ok(
    $$ select public.save_role_permissions('aaaaaaaa-0000-0000-0000-000000000001', '[
         {"role_id": 2, "action": "edit_grades", "scope": "tenant"}
       ]') $$,
    'the head can give staff edit_grades at Whole school'
);
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select lives_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000008',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 10}]') $$,
    'edit_grades at Whole school edits a course the TA isn''t on'
);

-- --- 11. The other actions stay capped ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select throws_ok(
    $$ select public.save_role_permissions('aaaaaaaa-0000-0000-0000-000000000001', '[
         {"role_id": 2, "action": "edit_thresholds", "scope": "tenant"}
       ]') $$,
    '23514', null,
    'edit_thresholds is still capped at assigned_courses for staff'
);

-- --- 12. The student ceiling didn't move ---
select throws_ok(
    $$ select public.save_role_permissions('aaaaaaaa-0000-0000-0000-000000000001', '[
         {"role_id": 3, "action": "view_sheet", "scope": "tenant"}
       ]') $$,
    '23514', null,
    'students still see only their own sheet'
);

select * from finish();
rollback;
