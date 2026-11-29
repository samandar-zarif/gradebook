begin;

select plan(11);

-- Test School: its head and a TA. Bilim: another school with its own head.
-- Courses run 2-15 Nov 2026: two weeks, Monday 2 Nov to Sunday 15 Nov.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'head@testschool.example'),
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example'),
    ('00000000-0000-0000-0000-000000000004', 'head@bilim.uz');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example'),
    ('aaaaaaaa-0000-0000-0000-000000000002', 'Bilim', 'https://bilim.uz');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 1, '00000000-0000-0000-0000-000000000001', 'head@testschool.example', 'Aziza', 'Karimova'),
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000002', 1, '00000000-0000-0000-0000-000000000004', 'head@bilim.uz', 'Nodir', 'Saidov');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';

-- --- 1-3. Mon/Wed/Fri generates the lessons once, and the course gets its bands ---
select lives_ok(
    $$ select public.create_course('aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 8',
                                   '2026-11-02', '2026-11-15', '{1,3,5}') $$,
    'the head creates a Mon/Wed/Fri course'
);

reset role;
select is(
    (select array_agg(l.lesson_date order by l.lesson_date)
     from public.lessons l join public.courses c on c.id = l.course_id where c.name = 'Cohort 8'),
    array['2026-11-02', '2026-11-04', '2026-11-06', '2026-11-09', '2026-11-11', '2026-11-13']::date[],
    'one lesson per Monday, Wednesday and Friday between the start and the end'
);
select is(
    (select count(*)::int from public.threshold_rules t join public.courses c on c.id = t.course_id
     where c.name = 'Cohort 8'),
    4,
    'the new course starts with the default bands'
);

-- --- 4-6. No weekdays → no lessons; every day → every date; the name is trimmed ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select public.create_course('aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 9', '2026-11-02', '2026-11-15');
select public.create_course('aaaaaaaa-0000-0000-0000-000000000001', '  Cohort 10  ', '2026-11-02', '2026-11-15', '{1,2,3,4,5,6,7}');

reset role;
select is(
    (select count(*)::int from public.lessons l join public.courses c on c.id = l.course_id where c.name = 'Cohort 9'),
    0,
    'no weekdays: no lessons (the sheet offers "Add lesson")'
);
select is(
    (select count(*)::int from public.lessons l join public.courses c on c.id = l.course_id where c.name = 'Cohort 10'),
    14,
    'every day: one lesson per date, start and end included'
);
select is(
    (select count(*)::int from public.courses where name = 'Cohort 10'),
    1,
    'the name is stored trimmed'
);

-- --- 7-9. What the form can get wrong ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select throws_ok(
    $$ select public.create_course('aaaaaaaa-0000-0000-0000-000000000001', 'cohort 8', '2026-11-02', '2026-11-15') $$,
    '23505', null,
    'a name the school already uses, in any letter case, is rejected'
);
select throws_ok(
    $$ select public.create_course('aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 11', '2026-11-02', '2026-11-15', '{1,8}') $$,
    '23514', 'weekdays are 1 (Monday) to 7 (Sunday)',
    'a weekday outside 1-7 is rejected'
);
select throws_ok(
    $$ select public.create_course('aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 11', '2026-11-15', '2026-11-02') $$,
    '23514', null,
    'an end before the start is rejected'
);

-- --- 10-11. Only the school's own head creates courses ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select throws_ok(
    $$ select public.create_course('aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 11', '2026-11-02', '2026-11-15') $$,
    '42501', null,
    'a TA cannot create a course'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000004"}';
select throws_ok(
    $$ select public.create_course('aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 11', '2026-11-02', '2026-11-15') $$,
    '42501', null,
    'another school''s head cannot create a course in Test School'
);

select * from finish();
rollback;
