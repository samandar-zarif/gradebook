begin;

select plan(16);

-- Test School, Cohort 7: the head, two TAs (Jasur and Malika, both role 2) and two students (Ali, Sara).
-- Lessons: one today (open month) and one on the last day of last month (closed below).
-- The TA role is set to own on edit_grades, correct_closed_grades and view_audit_log:
-- each TA may change only the cells they entered, and read only the changes they made.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'head@testschool.example'),
    ('00000000-0000-0000-0000-000000000002', 'jasur@testschool.example'),
    ('00000000-0000-0000-0000-000000000003', 'ali@testschool.example'),
    ('00000000-0000-0000-0000-000000000004', 'malika@testschool.example'),
    ('00000000-0000-0000-0000-000000000005', 'sara@testschool.example');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 1, '00000000-0000-0000-0000-000000000001', 'head@testschool.example', 'Aziza', 'Karimova'),
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'jasur@testschool.example', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000003', 'ali@testschool.example', 'Ali', 'Karimov'),
    ('d0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000004', 'malika@testschool.example', 'Malika', 'Sobirova'),
    ('d0000000-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000005', 'sara@testschool.example', 'Sara', 'Nazarova');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-01-01', '2099-12-31');

insert into public.course_members (tenant_id, course_id, member_id)
select 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', m
from unnest(array[
    'd0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000003',
    'd0000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000005']::uuid[]) m;

insert into public.lessons (id, tenant_id, course_id, lesson_date) values
    ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', current_date),
    ('e0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007',
        (date_trunc('month', current_date) - interval '1 day')::date);

-- Last month: Jasur entered Ali's score (as Jasur's account), then the head closes the month
insert into public.grades (tenant_id, course_id, lesson_id, member_id, score, updated_by) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000002',
     'd0000000-0000-0000-0000-000000000003', 70, '00000000-0000-0000-0000-000000000002');

-- --- 1-2. Which role kinds may choose own on view_sheet ---
select throws_ok(
    $$ update public.role_permissions set scope = 'own'
       where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'view_sheet' $$,
    '23514', null,
    'a TA can''t get own on view_sheet: no grade is about a TA, so it would show nothing'
);
update public.role_permissions set scope = 'none'
where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 3 and action = 'view_sheet';
select lives_ok(
    $$ update public.role_permissions set scope = 'own'
       where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 3 and action = 'view_sheet' $$,
    'a student still gets own on view_sheet: their own grades'
);

-- The TA role: own edits, corrections and history
update public.role_permissions set scope = 'own'
where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2
  and action in ('edit_grades', 'correct_closed_grades', 'view_audit_log');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select public.close_month('c0000000-0000-0000-0000-000000000007', date_trunc('month', current_date - interval '1 month')::date);

-- --- 3-4. An empty cell is anyone's to fill ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select lives_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 80}]') $$,
    'Jasur fills an empty cell (Ali, today)'
);
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000004"}';
select lives_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000005", "score": 90}]') $$,
    'Malika fills another empty cell (Sara, today)'
);

-- --- 5-8. Another TA's cell is not yours ---
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 10}]') $$,
    '42501', null,
    'Malika can''t overwrite the score Jasur entered'
);
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": null}]') $$,
    '42501', null,
    'nor clear it'
);
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007', '[
         {"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000005", "score": 95},
         {"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 10}
       ]') $$,
    '42501', null,
    'a save with her own cell and his cell is refused'
);
select is(
    (select score from public.grades where lesson_id = 'e0000000-0000-0000-0000-000000000001' and member_id = 'd0000000-0000-0000-0000-000000000005'),
    90::smallint,
    'and her own cell in that save is not saved either (all or nothing)'
);

-- --- 9-10. Your own cell stays yours until someone else saves it ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select lives_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 85}]') $$,
    'Jasur changes the score he entered'
);
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select public.save_grades('c0000000-0000-0000-0000-000000000007',
    '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 88}]');
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 86}]') $$,
    '42501', null,
    'after the head overwrites it, the cell is the head''s, not Jasur''s'
);

-- --- 11-12. Corrections of a closed month: only the cells you entered ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000004"}';
select throws_ok(
    $$ select public.correct_grade('e0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000003', 75::smallint, 'Re-marked') $$,
    '42501', null,
    'Malika can''t correct the closed score Jasur entered'
);
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select lives_ok(
    $$ select public.correct_grade('e0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000003', 75::smallint, 'Re-marked') $$,
    'Jasur corrects his own closed score'
);

-- --- 13-14. The audit log: by me (TA) or about me (student) ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000004"}';
select is(
    (select array_agg(distinct changed_by) from public.grade_history),
    array['d0000000-0000-0000-0000-000000000004']::uuid[],
    'Malika reads only the changes she made'
);

reset role;
update public.permission_ceilings set max_scope = 'own' where role_kind = 'student' and action = 'view_audit_log';
update public.role_permissions set scope = 'own'
where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 3 and action = 'view_audit_log';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000005"}';
select is(
    (select array_agg(distinct member_id) from public.grade_history),
    array['d0000000-0000-0000-0000-000000000005']::uuid[],
    'Sara reads only the history of her own grades'
);

-- --- 15. Ranks still nest: assigned_courses covers every cell of the course ---
reset role;
update public.role_permissions set scope = 'assigned_courses'
where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'edit_grades';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000004"}';
select lives_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 60}]') $$,
    'with assigned_courses, Malika overwrites any cell of her course'
);

-- --- 16. grade_author is internal ---
select throws_ok(
    $$ select public.grade_author('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003') $$,
    '42501', null,
    'the app can''t call grade_author: it would reveal who entered any cell'
);

select * from finish();
rollback;
