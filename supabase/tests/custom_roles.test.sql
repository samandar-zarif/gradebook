begin;

select plan(10);

-- Test School: the head, a TA (platform role 2) and Malika with Test School's own "Senior TA" role (500),
-- both staffed on Cohort 7. Bilim: another school, with its head.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'head@testschool.example'),
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example'),
    ('00000000-0000-0000-0000-000000000003', 'malika@testschool.example'),
    ('00000000-0000-0000-0000-000000000006', 'head@bilim.uz');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example'),
    ('aaaaaaaa-0000-0000-0000-000000000002', 'Bilim', 'https://bilim.uz');

-- Test School's own staff role: the trigger gives it a copy of Test School's TA permissions
insert into public.roles (id, tenant_id, kind, name) values
    (500, 'aaaaaaaa-0000-0000-0000-000000000001', 'staff', 'Senior TA');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 1,   '00000000-0000-0000-0000-000000000001', 'head@testschool.example', 'Aziza', 'Karimova'),
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2,   '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 500, '00000000-0000-0000-0000-000000000003', 'malika@testschool.example', 'Malika', 'Sobirova'),
    ('d0000000-0000-0000-0000-000000000006', 'aaaaaaaa-0000-0000-0000-000000000002', 1,   '00000000-0000-0000-0000-000000000006', 'head@bilim.uz', 'Nodir', 'Saidov');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-01-01', '2099-12-31');

insert into public.course_members (tenant_id, course_id, member_id) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000002'),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000003');

-- --- 1-2. A new custom role starts as a copy of its kind's platform role ---
select is(
    (select count(*)::int
     from public.role_permissions senior
     join public.role_permissions ta
       on ta.tenant_id = senior.tenant_id and ta.action = senior.action and ta.role_id = 2 and ta.scope = senior.scope
     where senior.role_id = 500),
    (select count(*)::int from public.actions),
    'a new staff role gets a full matrix row, equal to the school''s TA row'
);

insert into public.roles (id, tenant_id, kind, name) values
    (501, 'aaaaaaaa-0000-0000-0000-000000000001', 'student', 'Auditor');
select is(
    (select scope from public.role_permissions where role_id = 501 and action = 'view_sheet'),
    'own',
    'a new student role copies the Student row (own sheet)'
);

-- --- 3-4. Who can read the role ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is(
    (select name from public.roles where id = 500),
    'Senior TA',
    'a Test School member reads Test School''s own roles'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000006"}';
select is(
    (select count(*)::int from public.roles where tenant_id is not null),
    0,
    'Bilim''s head can''t see Test School''s roles'
);

-- --- 5-6. A school's role stays in that school ---
reset role;
select throws_ok(
    $$ insert into public.school_members (tenant_id, role_id, email, first_name, last_name)
       values ('aaaaaaaa-0000-0000-0000-000000000002', 500, 'x@bilim.uz', 'Xurshid', 'Bek') $$,
    '23514', null,
    'a Bilim member can''t be given Test School''s Senior TA role'
);
select throws_ok(
    $$ insert into public.role_permissions (tenant_id, role_id, action, scope)
       values ('aaaaaaaa-0000-0000-0000-000000000002', 500, 'view_sheet', 'none') $$,
    '23514', null,
    'and Bilim''s matrix can''t have a row for it'
);

-- --- 7-9. The head widens the Senior TA; the TA stays as is ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select lives_ok(
    $$ select public.save_role_permissions('aaaaaaaa-0000-0000-0000-000000000001',
         '[{"role_id": 500, "action": "close_month", "scope": "assigned_courses"}]') $$,
    'the head gives the Senior TA close_month'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select is(
    public.has_permission('close_month', 'c0000000-0000-0000-0000-000000000007'),
    true,
    'the Senior TA may close a month of their course'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
select is(
    public.has_permission('close_month', 'c0000000-0000-0000-0000-000000000007'),
    false,
    'the TA on the same course may not'
);

-- --- 10. The staff ceiling caps custom staff roles too ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select throws_ok(
    $$ select public.save_role_permissions('aaaaaaaa-0000-0000-0000-000000000001',
         '[{"role_id": 500, "action": "edit_thresholds", "scope": "tenant"}]') $$,
    '23514', null,
    'the Senior TA is still staff: never above assigned_courses'
);

select * from finish();
rollback;
