begin;

select plan(24);

-- Test School: head, TA (on Cohort 7), Ali (on Cohort 7), Vali (removed from Cohort 7).
-- Cohort 8 has nobody. Other school: Sardor, a student there.
-- Default matrix (tenants trigger): TA view_sheet/edit_grades = assigned_courses,
-- close_month = none; Student view_sheet = own.
--
-- The courses policy has two paths, and a course is visible if either says yes:
--   has_permission('view_sheet', id)  the matrix: head, tenant scope, or an ACTIVE link (assigned_courses)
--   is_course_member(id)              any link, removed ones included (a student's history)
-- Where a count could come from either path, the checks call both functions directly,
-- so it is clear which one let the caller in.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'head@testschool.example'),
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example'),
    ('00000000-0000-0000-0000-000000000003', 'ali@testschool.example'),
    ('00000000-0000-0000-0000-000000000004', 'vali@testschool.example'),
    ('00000000-0000-0000-0000-000000000005', 'sardor@other.uz');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example'),
    ('bbbbbbbb-0000-0000-0000-000000000002', 'Other school', 'https://other.uz');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 1, '00000000-0000-0000-0000-000000000001', 'head@testschool.example', 'Aziza', 'Karimova'),
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000003', 'ali@testschool.example', 'Ali', 'Karimov'),
    ('d0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', 3, '00000000-0000-0000-0000-000000000004', 'vali@testschool.example', 'Vali', 'Toshev'),
    ('d0000000-0000-0000-0000-000000000005', 'bbbbbbbb-0000-0000-0000-000000000002', 3, '00000000-0000-0000-0000-000000000005', 'sardor@other.uz', 'Sardor', 'Rahimov');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-11-01', '2027-01-31'),
    ('c0000000-0000-0000-0000-000000000008', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 8', '2026-12-01', '2027-02-28');

insert into public.course_members (tenant_id, course_id, member_id, removed_at) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000002', null),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000003', null),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000004', now());

set local role authenticated;

-- --- 1. The head sees every course of the school ---
-- has_permission returns true at step 4 (head kind), before the matrix is read.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select is((select count(*)::int from public.courses), 2, 'the head sees every course');

-- --- 2-5. The TA: assigned courses only, and only what the matrix allows ---
-- Cohort 7 is visible through has_permission (assigned_courses + an active link).
-- Cohort 8: no link, so both paths say no.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is((select count(*)::int from public.courses), 1, 'a TA sees only their assigned course');
select is(
    public.has_permission('edit_grades', 'c0000000-0000-0000-0000-000000000007'),
    true,
    'a TA may edit grades on their course (assigned_courses)'
);
select is(
    public.has_permission('edit_grades', 'c0000000-0000-0000-0000-000000000008'),
    false,
    'a TA may not edit grades on a course they are not on'
);
select is(
    public.has_permission('close_month', 'c0000000-0000-0000-0000-000000000007'),
    false,
    'a TA may not close the month (matrix: none)'
);

-- --- 6. The TA sees every link on their course: students and fellow TAs, removed included ---
-- course_members policy: has_permission('view_sheet', course_id, member_id). assigned_courses
-- needs the TA's OWN link to be active; the rows being read may be removed (Vali's).
select is((select count(*)::int from public.course_members), 3, 'a TA sees all links on their course');

-- --- 7-12. Ali, a student: their own records only ---
-- Ali's scope is own. Without an owner to compare, has_permission says no for the course
-- itself (8), so Ali sees Cohort 7 through is_course_member (9).
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select is((select count(*)::int from public.courses), 1, 'a student sees the course they are on');
select is(
    public.has_permission('view_sheet', 'c0000000-0000-0000-0000-000000000007'),
    false,
    'own: without an owner, has_permission does not open the course to a student'
);
select is(
    public.is_course_member('c0000000-0000-0000-0000-000000000007'),
    true,
    'is_course_member opens the course to a student linked to it'
);
select is((select count(*)::int from public.course_members), 1, 'a student sees only their own link, no classmates');
select is(
    public.has_permission('view_sheet', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000003'),
    true,
    'own: a student may view their own row'
);
select is(
    public.has_permission('view_sheet', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000004'),
    false,
    'own: a student may not view a classmate''s row'
);

-- --- 13-15. Vali, removed from Cohort 7, keeps their history ---
-- has_permission says no (own, no owner given); is_course_member says yes because removed
-- links count. That is the whole reason is_course_member exists.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000004"}';
select is((select count(*)::int from public.courses), 1, 'a student removed from a course still sees it (history)');
select is(
    public.has_permission('view_sheet', 'c0000000-0000-0000-0000-000000000007'),
    false,
    'has_permission does not open the course to a student removed from it'
);
select is(
    public.is_course_member('c0000000-0000-0000-0000-000000000007'),
    true,
    'is_course_member still counts a removed link (grade history)'
);

-- --- 16-18. Another school's member sees nothing of Test School ---
-- Schools never mix: has_permission finds no Test School membership for Sardor (step 2),
-- and Sardor has no link to the course, so both paths of the courses policy say no.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000005"}';
select is((select count(*)::int from public.courses), 0, 'a member of another school sees no Test School course');
select is(
    public.has_permission('view_sheet', 'c0000000-0000-0000-0000-000000000007'),
    false,
    'has_permission denies a member of another school (no membership in the course''s school)'
);
select is(
    public.is_course_member('c0000000-0000-0000-0000-000000000007'),
    false,
    'is_course_member is false for a member of another school'
);

-- --- 19. Lowering a ceiling takes effect at once (least, read live) ---
reset role;
update public.permission_ceilings set max_scope = 'none'
where role_kind = 'staff' and action = 'edit_grades';

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is(
    public.has_permission('edit_grades', 'c0000000-0000-0000-0000-000000000007'),
    false,
    'a lowered ceiling caps the TA at once, though their matrix cell is unchanged'
);

-- --- 20-21. An archived course is read-only, even for the head ---
-- Step 3 runs before the head check (step 4), and allows only actions marked is_read_only.
reset role;
update public.courses set archived_at = now() where id = 'c0000000-0000-0000-0000-000000000007';

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select is(
    public.has_permission('edit_thresholds', 'c0000000-0000-0000-0000-000000000007'),
    false,
    'nobody changes an archived course, the head included'
);
select is(
    public.has_permission('view_sheet', 'c0000000-0000-0000-0000-000000000007'),
    true,
    'an archived course can still be viewed'
);

-- --- 22-24. Removed from the school: everything is gone ---
-- The TA's link to Cohort 7 is still active (removed_at is null on course_members), but the
-- school membership is removed: step 2 of has_permission and is_course_member both require an
-- active school membership, so removal from the school wins over any course link.
reset role;
update public.school_members set removed_at = now() where id = 'd0000000-0000-0000-0000-000000000002';

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is((select count(*)::int from public.courses), 0, 'a member removed from the school sees no course');
select is(
    public.has_permission('view_sheet', 'c0000000-0000-0000-0000-000000000007'),
    false,
    'has_permission denies a removed member, even with an active course link'
);
select is(
    public.is_course_member('c0000000-0000-0000-0000-000000000007'),
    false,
    'is_course_member denies a removed member, even with an active course link'
);

select * from finish();
rollback;
