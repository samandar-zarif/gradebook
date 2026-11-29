begin;

select plan(9);

-- The four gaps scripts/attack.ts found (npm run attack), one test group each, so they stay closed.
-- Test School, Cohort 7: the head, a TA (Jasur), students Ali and Sara. Lessons today (open month):
-- 01 (Ali graded by Jasur), 02 (ungraded) and 04 (Sara graded by Jasur, the one the delete test
-- targets, so the other groups keep 01); 03 is last month's, closed by the head.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'head@testschool.example'),
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example'),
    ('00000000-0000-0000-0000-000000000003', 'ali@testschool.example'),
    ('00000000-0000-0000-0000-000000000004', 'sara@testschool.example');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 1, '00000000-0000-0000-0000-000000000001', 'head@testschool.example', 'Aziza', 'Karimova'),
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000003', 'ali@testschool.example', 'Ali', 'Karimov'),
    ('d0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000004', 'sara@testschool.example', 'Sara', 'Nazarova');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-01-01', '2099-12-31');

insert into public.course_members (tenant_id, course_id, member_id)
select 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', m
from unnest(array['d0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000003',
                  'd0000000-0000-0000-0000-000000000004']::uuid[]) m;

insert into public.lessons (id, tenant_id, course_id, lesson_date) values
    ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', current_date),
    ('e0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', current_date),
    ('e0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', current_date),
    ('e0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007',
        (date_trunc('month', current_date) - interval '1 day')::date);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select public.save_grades('c0000000-0000-0000-0000-000000000007',
    '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 70},
      {"lesson_id": "e0000000-0000-0000-0000-000000000004", "member_id": "d0000000-0000-0000-0000-000000000004", "score": 90}]');
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select public.close_month('c0000000-0000-0000-0000-000000000007', date_trunc('month', current_date - interval '1 month')::date);

-- --- 1-2. Finding 3: a TA without edit_grades can't wipe grades by deleting their lesson ---
reset role;
update public.role_permissions set scope = 'none'
where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'edit_grades';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
delete from public.lessons where id = 'e0000000-0000-0000-0000-000000000004';  -- graded
delete from public.lessons where id = 'e0000000-0000-0000-0000-000000000002';  -- ungraded
reset role;
select is(
    (select count(*)::int from public.lessons where id = 'e0000000-0000-0000-0000-000000000004'),
    1,
    'manage_lessons without edit_grades can''t delete a graded lesson (its grades would go with it)'
);
select is(
    (select count(*)::int from public.lessons where id = 'e0000000-0000-0000-0000-000000000002'),
    0,
    'but can still delete an ungraded lesson'
);

-- --- 3-6. Findings 1-2: a TA taken off the course loses it, own cells included ---
update public.role_permissions set scope = 'assigned_courses'
where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'edit_grades';
update public.course_members set removed_at = now()
where course_id = 'c0000000-0000-0000-0000-000000000007' and member_id = 'd0000000-0000-0000-0000-000000000002';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 10}]') $$,
    '42501', null,
    'a removed TA can''t change even the cell he entered (assigned_courses must not fall back to own)'
);
select is(
    public.has_permission('view_sheet', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000002'),
    false,
    'own doesn''t open a course to staff who aren''t on it'
);
select is((select count(*)::int from public.lessons), 0, 'a removed TA no longer reads the course''s lessons');

-- Students keep their history after leaving a course (the decision has_permission.test.sql checks)
reset role;
update public.course_members set removed_at = now()
where course_id = 'c0000000-0000-0000-0000-000000000007' and member_id = 'd0000000-0000-0000-0000-000000000003';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select is((select count(*)::int from public.grades), 1, 'a removed student still reads their own grades');

-- --- 7-9. Finding 4: corrections are for students only ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select throws_ok(
    $$ select public.correct_grade('e0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000002', 100::smallint, 'test') $$,
    'P0002', null,
    'a closed grade can''t be stored for a staff member'
);
select lives_ok(
    $$ select public.correct_grade('e0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000004', 80::smallint, 'Re-marked') $$,
    'a student''s closed grade is still corrected'
);
select lives_ok(
    $$ select public.correct_grade('e0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000003', 75::smallint, 'Re-marked after leaving') $$,
    'so is a student who left the course after the close'
);

select * from finish();
rollback;
