begin;

select plan(18);

-- Test School, Cohort 7, default bands (gift 90-100, none 70-89, warning 50-69, penalty 0-49).
-- The head closes October. People: the head, a TA, and students Ali, Sara, Vali (nothing graded)
-- and Bob (removed from the course).
-- October lessons: L1 (20 Oct, ×1), L2 (27 Oct, ×1), L3 (29 Oct, ×2). November: L4 (3 Nov).
--
-- The numbers are chosen so each check proves one rule:
--   Ali:  L1 60, L3 90, L4 10 → (60×1 + 90×2) / 3 = 80.0 → none. Unweighted it would be 75;
--         L4 is November and doesn't count.
--   Sara: L1 89, L2 90, L3 not graded → (89 + 90) / 2 = 89.5 → rounds to 90 → gift, as the app's
--         bandFor rounds. L3 is left out of both sums.
--   Vali: nothing graded → an outcome with no total and no band.
--   Bob:  graded on L1, but removed from the course → no outcome.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'head@testschool.example'),
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example'),
    ('00000000-0000-0000-0000-000000000003', 'ali@testschool.example'),
    ('00000000-0000-0000-0000-000000000004', 'sara@testschool.example'),
    ('00000000-0000-0000-0000-000000000005', 'vali@testschool.example'),
    ('00000000-0000-0000-0000-000000000006', 'bob@testschool.example');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 1, '00000000-0000-0000-0000-000000000001', 'head@testschool.example', 'Aziza', 'Karimova'),
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000003', 'ali@testschool.example', 'Ali', 'Karimov'),
    ('d0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000004', 'sara@testschool.example', 'Sara', 'Nazarova'),
    ('d0000000-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000005', 'vali@testschool.example', 'Vali', 'Toshev'),
    ('d0000000-0000-0000-0000-000000000006', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000006', 'bob@testschool.example', 'Bob', 'Rahimov');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-10-01', '2026-12-31');

insert into public.course_members (tenant_id, course_id, member_id, removed_at) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000002', null),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000003', null),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000004', null),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000005', null),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000006', now());

insert into public.lessons (id, tenant_id, course_id, lesson_date, weight) values
    ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-10-20', 1),
    ('e0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-10-27', 1),
    ('e0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-10-29', 2),
    ('e0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-11-03', 1);

insert into public.grades (tenant_id, course_id, lesson_id, member_id, score) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003', 60),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000003', 90),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000003', 10),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000004', 89),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000004', 90),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000006', 50);

set local role authenticated;

-- --- 1-2. Only close_month closes: the TA (none by default) and students can't ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select throws_ok(
    $$ select public.close_month('c0000000-0000-0000-0000-000000000007', '2026-10-01') $$,
    '42501', null,
    'a TA cannot close a month by default'
);
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select throws_ok(
    $$ select public.close_month('c0000000-0000-0000-0000-000000000007', '2026-10-01') $$,
    '42501', null,
    'a student cannot close a month'
);

-- --- 3. The head closes October ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select lives_ok(
    $$ select public.close_month('c0000000-0000-0000-0000-000000000007', '2026-10-01') $$,
    'the head closes October'
);

-- Read what the close stored as the owner (outcomes joined with the month's bands)
reset role;

-- --- 4-7. One outcome per active student, computed like the sheet ---
select is(
    (select array_agg(m.first_name order by m.first_name)
     from public.month_outcomes o join public.school_members m on m.id = o.member_id
     where o.course_id = 'c0000000-0000-0000-0000-000000000007'),
    array['Ali', 'Sara', 'Vali'],
    'every active student gets an outcome; the removed student and the TA do not'
);
select is(
    (select o.total::text || ' ' || b.kind
     from public.month_outcomes o
     join public.closed_month_bands b using (course_id, month, min_score)
     where o.member_id = 'd0000000-0000-0000-0000-000000000003'),
    '80.0 none',
    'the total is weighted, and a November lesson does not count for October'
);
select is(
    (select o.total::text || ' ' || b.kind
     from public.month_outcomes o
     join public.closed_month_bands b using (course_id, month, min_score)
     where o.member_id = 'd0000000-0000-0000-0000-000000000004'),
    '89.5 gift',
    'an ungraded lesson is left out, and 89.5 rounds up into the gift band, as in the app'
);
select is(
    (select coalesce(total::text, 'no total') || ', ' || coalesce(min_score::text, 'no band')
     from public.month_outcomes where member_id = 'd0000000-0000-0000-0000-000000000005'),
    'no total, no band',
    'a student with nothing graded gets an outcome with no total and no band'
);

-- --- 8. The month keeps its own copy of the bands ---
select is(
    (select count(*)::int from public.closed_month_bands
     where course_id = 'c0000000-0000-0000-0000-000000000007' and month = '2026-10-01'),
    4,
    'closing copies the course''s four bands into the month'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';

-- --- 9-11. What can't be closed ---
select throws_ok(
    $$ select public.close_month('c0000000-0000-0000-0000-000000000007', '2026-10-01') $$,
    '23505', null,
    'a month is closed only once'
);
select throws_ok(
    $$ select public.close_month('c0000000-0000-0000-0000-000000000007', '2099-01-01') $$,
    '23514', null,
    'a month that has not started cannot be closed'
);
select throws_ok(
    $$ select public.close_month('c0000000-0000-0000-0000-000000000007', '2026-09-15') $$,
    '23514', null,
    'a month is named by its first day'
);

-- --- 12. Closing really freezes the month ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000002", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 99}]') $$,
    '23514', null,
    'after the close, October''s grades are frozen'
);

-- --- 13-14. New bands don't change October, not even through a correction ---
-- The head widens gift to 80-100. Ali's 80.0 would now be a gift, but October keeps its bands.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select public.replace_threshold_rules('c0000000-0000-0000-0000-000000000007', '[
    {"kind": "gift",    "min": 80, "max": 100, "label": ""},
    {"kind": "none",    "min": 0,  "max": 79,  "label": ""}
]');
-- Ali's L1 corrected 60 → 81: (81 + 90×2) / 3 = 87.0. A gift under the new bands, none under October's.
select public.correct_grade('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003',
                            81::smallint, 'Re-checked homework');

reset role;
select is(
    (select o.total::text || ' ' || b.kind
     from public.month_outcomes o
     join public.closed_month_bands b using (course_id, month, min_score)
     where o.member_id = 'd0000000-0000-0000-0000-000000000003'),
    '87.0 none',
    'a correction recalculates the outcome against the bands October was closed with'
);
select is(
    (select o.total::text || ' ' || b.kind
     from public.month_outcomes o
     join public.closed_month_bands b using (course_id, month, min_score)
     where o.member_id = 'd0000000-0000-0000-0000-000000000004'),
    '89.5 gift',
    'other students'' outcomes are untouched by the correction and the new bands'
);

-- --- 15-17. Who reads outcomes: staff the course's, a student their own ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is((select count(*)::int from public.month_outcomes), 3, 'a TA sees every outcome of their course');

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select is((select count(*)::int from public.month_outcomes), 1, 'a student sees only their own outcome');
select is((select count(*)::int from public.closed_month_bands), 4, 'a student sees the month''s bands, to show their band');

-- --- 18. The app never writes outcomes directly ---
select throws_ok(
    $$ insert into public.month_outcomes (tenant_id, course_id, month, member_id)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007',
               '2026-10-01', 'd0000000-0000-0000-0000-000000000003') $$,
    '42501', null,
    'outcomes are written only by close_month and correct_grade'
);

select * from finish();
rollback;
