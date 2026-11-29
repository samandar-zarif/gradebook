begin;

select plan(10);

-- user1 has a pending application, user2 is the platform admin.

-- --- Setup (as owner) --------
-- user1 signs up without names in metadata, so their profile has none (until check 4)
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'user1@example.com'),
    ('00000000-0000-0001-9999-999999999999', 'user2@example.com');

insert into public.platform_admins (id) values ('00000000-0000-0001-9999-999999999999');

insert into public.school_applications (applicant_id, school_name, website, size, courses)
values ('00000000-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example', '51-200', 'Frontend development courses');

-- --- 1. A non-admin cannot approve ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select throws_ok(
    $$ select public.approve_application((select id from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001')) $$,
    '42501', null,
    'a non-admin cannot approve an application'
);

-- --- 2-3. Approving an applicant without a name fails and leaves nothing behind ---
set local request.jwt.claims = '{"sub": "00000000-0000-0001-9999-999999999999"}';
select throws_ok(
    $$ select public.approve_application((select id from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001')) $$,
    '23502', null,
    'approving fails when the applicant has no name'
);

reset role;
select is(
    (select count(*)::int from public.tenants where website = 'https://testschool.example'),
    0,
    'a failed approval creates no school'
);

-- --- 4. The admin approves ---
update public.profiles set first_name = 'Aziza', last_name = 'Karimova'
where id = '00000000-0000-0000-0000-000000000001';

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0001-9999-999999999999"}';
select lives_ok(
    $$ select public.approve_application((select id from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001')) $$,
    'a platform admin can approve an application'
);

-- --- 5-7. The school exists and the applicant is its head ---
reset role;
select is(
    (select status from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001'),
    'approved',
    'approve_application sets the status to approved'
);
select is(
    (select t.name from public.tenants t
     join public.school_applications a on a.tenant_id = t.id
     where a.applicant_id = '00000000-0000-0000-0000-000000000001'),
    'Test School',
    'approve_application creates the school'
);
select is(
    (select m.role_id from public.school_members m
     join public.school_applications a on a.tenant_id = m.tenant_id
     where a.applicant_id = '00000000-0000-0000-0000-000000000001'
       and m.user_id = '00000000-0000-0000-0000-000000000001'),
    1,
    'the applicant becomes head teacher of the new school'
);

-- --- 8. The new head can read their school ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select is(
    (select name from public.tenants),
    'Test School',
    'the new head can read their school'
);

-- --- 9-10. A decided application can't be decided again ---
set local request.jwt.claims = '{"sub": "00000000-0000-0001-9999-999999999999"}';
select throws_ok(
    $$ select public.approve_application((select id from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001')) $$,
    'P0002', null,
    'approving twice fails'
);
select throws_ok(
    $$ select public.reject_application((select id from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001'), 'too late') $$,
    'P0002', null,
    'rejecting an approved application fails'
);

select * from finish();
rollback;
