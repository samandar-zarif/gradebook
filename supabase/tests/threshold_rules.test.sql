begin;

select plan(12);

-- Test School, Cohort 7: the head (edit_thresholds always), a TA (edit_thresholds = none by default,
-- view_sheet = assigned_courses) and Ali (a student). Cohort 7 gets the default bands on insert.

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

-- --- 1. A new course starts with the default bands ---
select is(
    (select array_agg(kind || ' ' || min_score || '-' || max_score order by min_score desc)
     from public.threshold_rules where course_id = 'c0000000-0000-0000-0000-000000000007'),
    array['gift 90-100', 'none 70-89', 'warning 50-69', 'penalty 0-49'],
    'a new course gets the default bands, covering 0-100'
);

set local role authenticated;

-- --- 2-4. Who sees the bands: the course's staff and its students ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is((select count(*)::int from public.threshold_rules), 4, 'a TA sees the bands of their course');

-- The student page shows "3 points from Gift", so students read the bands too
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select is((select count(*)::int from public.threshold_rules), 4, 'a student sees the bands of their course');

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select throws_ok(
    $$ insert into public.threshold_rules (tenant_id, course_id, min_score, max_score, kind)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 0, 100, 'gift') $$,
    '42501', null,
    'bands are written only through replace_threshold_rules'
);

-- --- 5-6. The head replaces the whole set ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select lives_ok(
    $$ select public.replace_threshold_rules('c0000000-0000-0000-0000-000000000007', '[
         {"kind": "gift",    "min": 85, "max": 100, "label": "  Course merch  "},
         {"kind": "none",    "min": 60, "max": 84,  "label": ""},
         {"kind": "penalty", "min": 0,  "max": 59,  "label": "Retake week"}
       ]') $$,
    'the head saves a new set of three bands'
);
select is(
    (select array_agg(kind || ' ' || min_score || '-' || max_score || ' ' || label order by min_score desc)
     from public.threshold_rules),
    array['gift 85-100 Course merch', 'none 60-84 ', 'penalty 0-59 Retake week'],
    'the old set is replaced, and labels are trimmed'
);

-- --- 7-9. The set must cover 0-100 exactly once ---
select throws_ok(
    $$ select public.replace_threshold_rules('c0000000-0000-0000-0000-000000000007', '[
         {"kind": "gift", "min": 90, "max": 100, "label": ""},
         {"kind": "none", "min": 0,  "max": 79,  "label": ""}
       ]') $$,
    '23514', 'bands must cover 0-100 exactly once',
    'a gap (80-89 has no band) is rejected'
);
select throws_ok(
    $$ select public.replace_threshold_rules('c0000000-0000-0000-0000-000000000007', '[
         {"kind": "gift", "min": 50, "max": 100, "label": ""},
         {"kind": "none", "min": 0,  "max": 60,  "label": ""}
       ]') $$,
    '23514', 'bands must cover 0-100 exactly once',
    'an overlap (50-60 has two bands) is rejected'
);
select is(
    (select count(*)::int from public.threshold_rules),
    3,
    'a rejected save leaves the previous set untouched'
);

-- --- 10. One band's own rules are the table's checks ---
select throws_ok(
    $$ select public.replace_threshold_rules('c0000000-0000-0000-0000-000000000007', '[
         {"kind": "bonus", "min": 0, "max": 100, "label": ""}
       ]') $$,
    '23514', null,
    'an unknown kind is rejected'
);

-- --- 11-12. Only edit_thresholds saves: the TA (none by default) and students can't ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select throws_ok(
    $$ select public.replace_threshold_rules('c0000000-0000-0000-0000-000000000007',
         '[{"kind": "gift", "min": 0, "max": 100, "label": ""}]') $$,
    '42501', null,
    'a TA cannot edit thresholds by default'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select throws_ok(
    $$ select public.replace_threshold_rules('c0000000-0000-0000-0000-000000000007',
         '[{"kind": "gift", "min": 0, "max": 100, "label": ""}]') $$,
    '42501', null,
    'a student cannot edit thresholds'
);

select * from finish();
rollback;
