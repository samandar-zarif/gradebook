begin;

select plan(14);

-- Test School: head (user1) and a TA (user2). Other school: a student (user3).

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'head@testschool.example'),
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example'),
    ('00000000-0000-0000-0000-000000000003', 'student@other.uz');

-- Creating a tenant fires tenants_create_default_permissions (22 cells each)
insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example'),
    ('bbbbbbbb-0000-0000-0000-000000000002', 'Other school', 'https://other.uz');

insert into public.school_members (tenant_id, role_id, user_id, email, first_name, last_name) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 1, '00000000-0000-0000-0000-000000000001', 'head@testschool.example', 'Aziza', 'Karimova'),
    ('aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev'),
    ('bbbbbbbb-0000-0000-0000-000000000002', 3, '00000000-0000-0000-0000-000000000003', 'student@other.uz', 'Ali', 'Karimov');

--- -- 0. A new school gets its default matrix --- 
select is(
    (select count(*)::int from public.role_permissions 
    where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
    22,
    'every approved school gets default permission rows for TA and student (11 actions each so far)'
);

--- -- 1. Two schools have 44 rows in total ---
select is(
    (select count(*)::int from public.role_permissions
     where tenant_id in ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002')),
    44,
    '2 schools have 44 rows in total'
);

-- --- 2-3. Members read their own school's matrix only

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';

select is(
    (select count(*)::int from public.role_permissions),
    22,
    'a TA reads their school''s matrix (and only theirs while 44 cells exist)'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003"}';
select is(
    (select count(*)::int from public.role_permissions where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
    0,
    'a member of another school cannot read Test School''s matrix'
);

-- -- --- 4. Only the head writes: a TA's update hits 0 rows, no error ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
update public.role_permissions set scope = 'assigned_courses'
where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'close_month';

select is(
    (select scope from public.role_permissions
     where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'close_month'),
    'none',
    'a TA cannot change the matrix'
);

-- --- 5-6. The head can raise a cell up to the ceiling ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select lives_ok(
    $$ update public.role_permissions set scope = 'assigned_courses'
       where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'close_month' $$,
    'the head can give TAs close_month up to the ceiling' -- close_month's default value is none, the ceiling is assigned_courses
);
select is(
    (select scope from public.role_permissions
     where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'close_month'),
    'assigned_courses',
    'the head''s change is saved'
);

-- --- 7. Above the ceiling: the ceiling trigger (staff x edit_thresholds max = assigned_courses) ---
select throws_ok(
    $$ update public.role_permissions set scope = 'tenant'
       where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'edit_thresholds' $$, -- still capped at assigned_courses for staff
    '23514', null,
    'the head cannot go above the ceiling'
);

-- --- 8. A meaningless pair (manage_lessons has no "own") ---
-- own (rank 1) is under the staff ceiling (assigned_courses, 2), but the pair isn't in
-- action_scopes for staff, so the ceiling trigger's role-kind check stops it (23514).
-- The action_scopes foreign key stays behind it as a second line (BEFORE triggers run first).
select throws_ok(
    $$ update public.role_permissions set scope = 'own'
       where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'manage_lessons' $$,
    '23514', null,
    'a cell cannot use a scope its action does not allow'
);

-- --- 9. The column grant: only scope can change ---
select throws_ok(
    $$ update public.role_permissions set role_id = 3
       where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'view_sheet' $$,
    '42501', null,
    'the head cannot move a cell to another role'
);

-- --- 10. Head cells are refused, even for the owner (triggers fire for everyone) ---
reset role;
select throws_ok(
    $$ insert into public.role_permissions (tenant_id, role_id, action, scope)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 1, 'view_sheet', 'tenant') $$,
    '42501', null,
    'no cell can be stored for the head teacher role'
);

-- --- 11. A lowered ceiling doesn't block re-saving an unchanged cell (step 0) ---
-- As owner: the platform lowers staff x close_month below Test School's stored assigned_courses
update public.permission_ceilings set max_scope = 'none'
where role_kind = 'staff' and action = 'close_month';

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select lives_ok(
    $$ update public.role_permissions set scope = 'assigned_courses'
       where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'close_month' $$,
    're-saving an unchanged cell above a lowered ceiling still works'
);

-- --- 12. ...but lowering the ceiling did not rewrite the school's choice ---
select is(
    (select scope from public.role_permissions
     where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'close_month'),
    'assigned_courses',
    'lowering a ceiling keeps the school''s stored choice'
);

-- --- 13. A missing ceiling counts as none (fail closed: coalesce) ---
reset role;
delete from public.permission_ceilings where role_kind = 'staff' and action = 'invite_students';

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select throws_ok(
    $$ update public.role_permissions set scope = 'assigned_courses'
       where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'invite_students' $$,
    '23514', null,
    'an action without a ceiling allows nothing above none'
);

select * from finish();
rollback;
