begin;

select plan(14);

-- Test School, Cohort 7: a TA (edit_grades = assigned_courses), students Ali and Sara, and Vali
-- (removed from the course). Lessons: L1 on 20 Oct (October is closed), L2 on 3 Nov (open).

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example'),
    ('00000000-0000-0000-0000-000000000003', 'ali@testschool.example'),
    ('00000000-0000-0000-0000-000000000004', 'vali@testschool.example'),
    ('00000000-0000-0000-0000-000000000006', 'sara@testschool.example');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000003', 'ali@testschool.example', 'Ali', 'Karimov'),
    ('d0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000004', 'vali@testschool.example', 'Vali', 'Toshev'),
    ('d0000000-0000-0000-0000-000000000006', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000006', 'sara@testschool.example', 'Sara', 'Nazarova');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-10-01', '2026-12-31');

insert into public.course_members (tenant_id, course_id, member_id, removed_at) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000002', null),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000003', null),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000004', now()),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000006', null);

insert into public.lessons (id, tenant_id, course_id, lesson_date) values
    ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-10-20'),
    ('e0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-11-03');

insert into public.closed_months (tenant_id, course_id, month) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-10-01');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';

-- --- 1-2. The TA grades Ali and Sara in one call ---
select lives_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007', '[
         {"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 85},
         {"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000006", "score": 70}
       ]') $$,
    'a TA saves several cells in one call'
);
select is((select count(*)::int from public.grades), 2, 'both cells are saved');

-- --- 3-4. 0 is a score; null clears the cell (no row) ---
select public.save_grades('c0000000-0000-0000-0000-000000000007',
    '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 0}]');
select is(
    (select score::int from public.grades where member_id = 'd0000000-0000-0000-0000-000000000003'),
    0,
    'a 0 is stored as a real score'
);

select public.save_grades('c0000000-0000-0000-0000-000000000007',
    '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": null}]');
select is(
    (select count(*)::int from public.grades where member_id = 'd0000000-0000-0000-0000-000000000003'),
    0,
    'null clears the cell: no row, so "not graded" stays different from 0'
);

-- Put Ali's 85 back for the checks below
select public.save_grades('c0000000-0000-0000-0000-000000000007',
    '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 85}]');

-- --- 5-6. One call is one transaction: a bad cell saves nothing ---
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007', '[
         {"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000006", "score": 99},
         {"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 150}
       ]') $$,
    '23514', null,
    'a score above 100 is rejected'
);
select is(
    (select score::int from public.grades where member_id = 'd0000000-0000-0000-0000-000000000006'),
    70,
    'the valid cell of a failed call is not saved either (all or nothing)'
);

-- --- 7. Whole scores only ---
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 87.5}]') $$,
    '22P02', null,
    'a fractional score is rejected'
);

-- --- 8-9. Only active students of the course are graded ---
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000004", "score": 80}]') $$,
    'P0002', null,
    'a student removed from the course is not graded'
);
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000002", "score": 80}]') $$,
    'P0002', null,
    'staff are not graded'
);

-- --- 10. A closed month's grades are frozen (October) ---
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 90}]') $$,
    '23514', null,
    'save_grades cannot write into a closed month'
);

-- --- 11. The app never writes the table directly ---
select throws_ok(
    $$ insert into public.grades (tenant_id, course_id, lesson_id, member_id, score)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007',
               'e0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000006', 100) $$,
    '42501', null,
    'grades can only be written through save_grades'
);

-- --- 12. The TA sees the whole sheet of their course ---
select is((select count(*)::int from public.grades), 2, 'a TA sees every grade of their course');

-- --- 13-14. Ali: own grades only, and no saving (edit_grades = none) ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select is((select count(*)::int from public.grades), 1, 'a student sees only their own grades');
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 100}]') $$,
    '42501', null,
    'a student cannot save grades'
);

select * from finish();
rollback;
