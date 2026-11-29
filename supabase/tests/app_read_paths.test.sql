begin;

select plan(15);

-- Test School: the head, a TA on Course A, students Ali and Sara (Course A) and Vali (Course B only).
-- Bilim: another school, with its head and Course C. Plus a platform admin and one applicant.
-- Course A runs across today, so its current month is today's month.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'head@testschool.example'),
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example'),
    ('00000000-0000-0000-0000-000000000003', 'ali@testschool.example'),
    ('00000000-0000-0000-0000-000000000004', 'sara@testschool.example'),
    ('00000000-0000-0000-0000-000000000005', 'vali@testschool.example'),
    ('00000000-0000-0000-0000-000000000006', 'head@bilim.uz'),
    ('00000000-0000-0000-0000-000000000007', 'admin@gradebook.uz'),
    ('00000000-0000-0000-0000-000000000008', 'new@school.uz');

update public.profiles set first_name = 'Nodira', last_name = 'Qosimova' where id = '00000000-0000-0000-0000-000000000008';
insert into public.platform_admins (id) values ('00000000-0000-0000-0000-000000000007');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example'),
    ('aaaaaaaa-0000-0000-0000-000000000002', 'Bilim', 'https://bilim.uz');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 1, '00000000-0000-0000-0000-000000000001', 'head@testschool.example', 'Aziza', 'Karimova'),
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000003', 'ali@testschool.example', 'Ali', 'Karimov'),
    ('d0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000004', 'sara@testschool.example', 'Sara', 'Nazarova'),
    ('d0000000-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000005', 'vali@testschool.example', 'Vali', 'Toshev'),
    ('d0000000-0000-0000-0000-000000000006', 'aaaaaaaa-0000-0000-0000-000000000002', 1, '00000000-0000-0000-0000-000000000006', 'head@bilim.uz', 'Nodir', 'Saidov');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', 'Course A', '2026-01-01', '2099-12-31'),
    ('c0000000-0000-0000-0000-00000000000b', 'aaaaaaaa-0000-0000-0000-000000000001', 'Course B', '2026-01-01', '2099-12-31'),
    ('c0000000-0000-0000-0000-00000000000c', 'aaaaaaaa-0000-0000-0000-000000000002', 'Course C', '2026-01-01', '2099-12-31');

insert into public.course_members (tenant_id, course_id, member_id) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-000000000002'),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-000000000003'),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-000000000004'),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-00000000000b', 'd0000000-0000-0000-0000-000000000005');

insert into public.lessons (id, tenant_id, course_id, lesson_date) values
    ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-00000000000a', current_date);

insert into public.school_applications (applicant_id, school_name, website, size, courses) values
    ('00000000-0000-0000-0000-000000000008', 'New School', 'https://new.uz', '1-50', 'Python for teenagers, two evening groups');

set local role authenticated;

-- --- 1-3. Names: staff see their courses' people, students only themselves and the head ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is(
    (select array_agg(first_name order by first_name) from public.school_members),
    array['Ali', 'Aziza', 'Jasur', 'Sara'],
    'a TA sees their course''s people and the head, not students of other courses'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select is(
    (select array_agg(first_name order by first_name) from public.school_members),
    array['Ali', 'Aziza'],
    'a student sees only themselves and the head, never classmates'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000006"}';
select is(
    (select array_agg(first_name order by first_name) from public.school_members),
    array['Nodir'],
    'another school''s head sees nobody in Test School'
);

-- --- 4-8. course_summaries: the Courses page ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select public.save_grades('c0000000-0000-0000-0000-00000000000a', '[
    {"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 80},
    {"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000004", "score": 91}
]');

select is(
    (select name || ': ' || student_count || ' students, ' || lesson_count || ' lesson, staff ' || array_to_string(staff, ', ')
     from public.course_summaries()),
    'Course A: 2 students, 1 lesson, staff Jasur Aliyev',
    'a TA gets one summary, for their course, with counts and staff'
);
select is(
    (select current_month_avg::text || ', last edit by ' || last_edit_by from public.course_summaries()),
    '85.5, last edit by Jasur Aliyev',
    'the summary has the current month''s average and the last editor'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select is((select count(*)::int from public.course_summaries()), 2, 'the head gets every course of their school');

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select is((select count(*)::int from public.course_summaries()), 0, 'a student gets no summaries (they have their own page)');

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000006"}';
select is(
    (select array_agg(name) from public.course_summaries()),
    array['Course C'],
    'another school''s head gets only their own school''s courses'
);

-- --- 9-10. list_applications: the platform admin's list ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000007"}';
select is(
    (select school_name || ' by ' || applicant_name || ' <' || applicant_email || '>, ' || status
     from public.list_applications() where applicant_email = 'new@school.uz'),
    'New School by Nodira Qosimova <new@school.uz>, pending',
    'the platform admin sees each application with the applicant''s name and email'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select throws_ok($$ select * from public.list_applications() $$, '42501', null, 'a head cannot list applications');

-- --- 11-15. save_role_permissions: one save is one transaction ---
select lives_ok(
    $$ select public.save_role_permissions('aaaaaaaa-0000-0000-0000-000000000001',
         '[{"role_id": 2, "action": "edit_thresholds", "scope": "assigned_courses"}]') $$,
    'the head saves a matrix cell'
);
select is(
    (select scope from public.role_permissions
     where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'edit_thresholds'),
    'assigned_courses',
    'the cell is saved'
);

select throws_ok(
    $$ select public.save_role_permissions('aaaaaaaa-0000-0000-0000-000000000001', '[
         {"role_id": 2, "action": "close_month", "scope": "assigned_courses"},
         {"role_id": 2, "action": "edit_thresholds", "scope": "tenant"}
       ]') $$,
    '23514', null,
    'a cell above the ceiling is rejected'
);
select is(
    (select scope from public.role_permissions
     where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'close_month'),
    'none',
    'and the valid cell of that save is not saved either (all or nothing)'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000006"}';
select throws_ok(
    $$ select public.save_role_permissions('aaaaaaaa-0000-0000-0000-000000000001',
         '[{"role_id": 2, "action": "close_month", "scope": "assigned_courses"}]') $$,
    '42501', null,
    'another school''s head cannot save Test School''s matrix'
);

select * from finish();
rollback;
