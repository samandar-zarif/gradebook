begin;

select plan(9);

-- Test School, Cohort 7: a TA and Ali (a student), both linked. Cohort 8: nobody.
-- Default matrix: TA manage_lessons = assigned_courses; Student manage_lessons = none.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example'),
    ('00000000-0000-0000-0000-000000000003', 'ali@testschool.example');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example'),
    ('bbbbbbbb-0000-0000-0000-000000000002', 'Other school', 'https://other.uz');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000003', 'ali@testschool.example', 'Ali', 'Karimov');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-11-01', '2027-01-31'),
    ('c0000000-0000-0000-0000-000000000008', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 8', '2026-12-01', '2027-02-28');

insert into public.course_members (tenant_id, course_id, member_id) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000002'),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000003');

set local role authenticated;

-- --- 1-2. The TA manages lessons on their course (manage_lessons = assigned_courses) ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select lives_ok(
    $$ insert into public.lessons (tenant_id, course_id, lesson_date, topic, weight)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-11-03', 'Flexbox', 1.5) $$,
    'a TA adds a lesson to their course, with a half weight'
);
select throws_ok(
    $$ insert into public.lessons (tenant_id, course_id, lesson_date)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000008', '2026-12-02') $$,
    '42501', null,
    'a TA cannot add a lesson to a course they are not on (insert: with check fails)'
);

-- --- 3-4. Weights: halves from 0.5 to 5, nothing else ---
-- As the TA, who may add lessons here: only the check constraint can stop these.
select throws_ok(
    $$ insert into public.lessons (tenant_id, course_id, lesson_date, weight)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-11-05', 1.3) $$,
    '23514', null,
    'a weight that is not a half (1.3) is rejected'
);
select throws_ok(
    $$ insert into public.lessons (tenant_id, course_id, lesson_date, weight)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-11-05', 0) $$,
    '23514', null,
    'a zero weight is rejected (it would drop the lesson from the total)'
);

-- --- 5. Same-school safety: the composite foreign key ---
select throws_ok(
    $$ insert into public.lessons (tenant_id, course_id, lesson_date)
       values ('bbbbbbbb-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000007', '2026-11-05') $$,
    '23503', null,
    'a lesson cannot claim another school than its course''s'
);

-- --- 6-7. Ali sees the lesson but cannot change it (manage_lessons = none) ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select is((select count(*)::int from public.lessons), 1, 'a student sees the lessons of their course');

update public.lessons set topic = 'Hacked' where course_id = 'c0000000-0000-0000-0000-000000000007';
select is(
    (select topic from public.lessons where course_id = 'c0000000-0000-0000-0000-000000000007'),
    'Flexbox',
    'a student cannot edit a lesson (update: 0 rows, no error)'
);

-- --- 8-9. The TA edits and deletes their course's lesson ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
update public.lessons set topic = 'Flexbox and Grid' 
where course_id = 'c0000000-0000-0000-0000-000000000007';

select is(
    (select topic from public.lessons where course_id = 'c0000000-0000-0000-0000-000000000007'),
    'Flexbox and Grid',
    'a TA edits a lesson on their course'
);

delete from public.lessons where course_id = 'c0000000-0000-0000-0000-000000000007';
select is((select count(*)::int from public.lessons), 0, 'a TA deletes a lesson on their course');

select * from finish();
rollback;
