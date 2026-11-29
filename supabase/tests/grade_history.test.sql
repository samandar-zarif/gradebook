begin;

select plan(16);

-- Test School, Cohort 7: the head, a TA (edit_grades = assigned_courses, view_audit_log = none) and
-- Ali. L1 on 20 Oct had Ali at 70 before October was closed; L2 on 3 Nov is open.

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
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-10-01', '2026-12-31');

insert into public.course_members (tenant_id, course_id, member_id) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000002'),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000003');

insert into public.lessons (id, tenant_id, course_id, lesson_date) values
    ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-10-20'),
    ('e0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-11-03');

-- October's grade, entered before October was closed (logged with changed_by null: no member)
insert into public.grades (tenant_id, course_id, lesson_id, member_id, score) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007',
     'e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003', 70);

insert into public.closed_months (tenant_id, course_id, month) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-10-01');

set local role authenticated;

-- --- 1-5. Every change is logged: entered, changed, unchanged, cleared ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select public.save_grades('c0000000-0000-0000-0000-000000000007',
    '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 85}]');
select public.save_grades('c0000000-0000-0000-0000-000000000007',
    '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 90}]');
select public.save_grades('c0000000-0000-0000-0000-000000000007',
    '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 90}]');
select public.save_grades('c0000000-0000-0000-0000-000000000007',
    '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": null}]');

-- Read the log as the owner (the TA can't: view_audit_log = none, check 6)
reset role;
select is(
    (select count(*)::int from public.grade_history where lesson_id = 'e0000000-0000-0000-0000-000000000002'),
    3,
    'three real changes logged; re-saving the same 90 is not a change'
);
select is(
    (select array_agg(coalesce(old_score::text, '-') || '>' || coalesce(new_score::text, '-') order by id)
     from public.grade_history where lesson_id = 'e0000000-0000-0000-0000-000000000002'),
    array['->85', '85>90', '90>-'],
    'the log reads: entered 85, changed to 90, cleared (- = no grade)'
);
select is(
    (select count(*)::int from public.grade_history
     where lesson_id = 'e0000000-0000-0000-0000-000000000002'
       and changed_by = 'd0000000-0000-0000-0000-000000000002'),
    3,
    'every change names the TA''s membership as the editor'
);
select is(
    (select reason from public.grade_history where lesson_id = 'e0000000-0000-0000-0000-000000000002' limit 1),
    null,
    'ordinary edits have no reason'
);
set local role authenticated;
select throws_ok(
    $$ insert into public.grade_history (tenant_id, course_id, lesson_id, member_id, new_score)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007',
               'e0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000003', 100) $$,
    '42501', null,
    'nothing writes the log from the app'
);

-- --- 6-7. Who reads the log: the head yes, the TA not by default ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is((select count(*)::int from public.grade_history), 0, 'a TA cannot read the log (view_audit_log = none)');

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select is((select count(*)::int from public.grade_history), 4, 'the head reads the whole log');

-- --- 8-10. The head corrects October (closed) with a reason ---
select lives_ok(
    $$ select public.correct_grade('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003',
                                   75::smallint, 'Re-checked homework') $$,
    'the head corrects a closed month''s grade with a reason'
);
select is(
    (select score::int from public.grades where lesson_id = 'e0000000-0000-0000-0000-000000000001'),
    75,
    'the corrected score is saved'
);
select is(
    (select reason from public.grade_history
     where lesson_id = 'e0000000-0000-0000-0000-000000000001' and new_score = 75),
    'Re-checked homework',
    'the correction is logged with its reason'
);

-- --- 11. The door closes again after correct_grade ---
-- Same transaction, right after the correction: the freeze must hold again.
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 99}]') $$,
    '23514', null,
    'after a correction, save_grades still cannot write into the closed month'
);

-- --- 12-13. A correction needs a reason, and only a closed month needs a correction ---
select throws_ok(
    $$ select public.correct_grade('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003',
                                   80::smallint, '   ') $$,
    '23514', null,
    'a blank reason is rejected'
);
select throws_ok(
    $$ select public.correct_grade('e0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000003',
                                   80::smallint, 'Typo') $$,
    'P0002', null,
    'an open month is not corrected: use save_grades'
);

-- --- 14-15. The TA cannot correct (correct_closed_grades = none), nor can a student ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select throws_ok(
    $$ select public.correct_grade('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003',
                                   80::smallint, 'Typo') $$,
    '42501', null,
    'a TA cannot correct a closed month by default'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select throws_ok(
    $$ select public.correct_grade('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003',
                                   100::smallint, 'I deserve it') $$,
    '42501', null,
    'a student cannot correct their own grade'
);

-- --- 16. Deleting a course with graded cells still works ---
-- The cascade deletes its grades; the history trigger must not log those (the course and its
-- history are going too), or the delete would fail on the history's foreign key.
reset role;
select lives_ok(
    $$ delete from public.courses where id = 'c0000000-0000-0000-0000-000000000007' $$,
    'a course with grades and history can be deleted'
);

select * from finish();
rollback;
