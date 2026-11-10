begin;
select plan(7);

-- Setup (as owner): user1 = platform admin, user2 = ordinary signed-in user
-- (you've written this twice already: auth.users insert + platform_admins insert)
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'user1@example.com'),
    ('00000000-0000-0000-0000-000000000002', 'user2@example.com');

insert into public.platform_admins (id) values ('00000000-0000-0000-0000-000000000001');

-- 1. The seed is complete: 2 kinds × 11 actions
select is((select count(*)::int from public.permission_ceilings), 22, 'every kind × action has a ceiling');

-- 2. A non-admin's update changes nothing        → set role + claims for user2, update, then is(...)
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';

update public.permission_ceilings set max_scope = 'tenant'
where role_kind = 'staff' and action = 'edit_thresholds';

select is(
    (select max_scope from public.permission_ceilings where role_kind = 'staff' and action = 'edit_thresholds'),
    'assigned_courses',
    'a non-admin cannot change a ceiling'
);
-- 3. The admin can lower a ceiling               → claims for user1, update staff × close_month to 'none', is(...)
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
update public.permission_ceilings set max_scope = 'none'
where role_kind = 'staff' and action = 'close_month';

select is(
    (select max_scope from public.permission_ceilings where role_kind = 'staff' and action = 'close_month'),
    'none',
    'a platform admin can lower a ceiling'
);
-- 4. A scope that doesn't exist is rejected   → throws_ok(... 'everything' ..., '23503', ...)
select throws_ok(
    $$ 
    update public.permission_ceilings set max_scope = 'everything'
    where role_kind = 'staff' and action = 'close_month';
    $$,
    '23503', null,
    'a non-existent scope is rejected'
);

-- 5. The admin can change max_scope only, not which action a ceiling belong to
select throws_ok($$
    update public.permission_ceilings set action = 'edit_grades'
    where role_kind = 'staff' and action = 'manage_roles'; -- manage_roles has 'none' ceiling, edit_grades has 'assigned_courses'
    $$, 
    '42501', 
    null, -- expected error message (null = don't check it, only the code)
    'a platform admin cannot move a ceiling to another action' -- the test's name in the output
);

-- 6. The admin can't rename an action  
select throws_ok(
    $$
    update public.actions set label = 'Pause month - writing is blocked for the remaining lessons but old grades can be corrected'
    where id = 'close_month'; -- actually means completely closed
    $$,
    '42501', 
    'permission denied for table actions',
    'actions cannot be edited from the app even if you are a platform admin '
);

-- 7. A meaningless pair is rejected (close_month has no "own")
select throws_ok(
    $$ update public.permission_ceilings set max_scope = 'own'
       where role_kind = 'staff' and action = 'close_month' $$,
    '23503', null,
    'a ceiling cannot use a scope its action does not allow'
);


select * from finish();
rollback;
