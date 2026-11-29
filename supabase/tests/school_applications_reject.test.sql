begin;

select plan(7);

-- user1 has a pending application, user2 is the platform admin.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'user1@example.com'),
    ('00000000-0000-0001-9999-999999999999', 'user2@example.com');

insert into public.platform_admins (id) values ('00000000-0000-0001-9999-999999999999');

insert into public.school_applications (applicant_id, school_name, website, size, courses)
values ('00000000-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example', '51-200', 'Frontend development courses');

-- --- 1. A non-admin cannot reject ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select throws_ok(
    $$ select public.reject_application((select id from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001'), 'rejection reason') $$,
    '42501', null,
    'a non-admin cannot reject an application'
);

-- --- 2. An admin can reject ---
set local request.jwt.claims = '{"sub": "00000000-0000-0001-9999-999999999999"}';
select lives_ok(
    $$ select public.reject_application((select id from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001'), 'Website is down') $$,
    'a platform admin can reject an application'
);

-- --- 3-4. Status and reason are saved ---
select is(
    (select status from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001'),
    'rejected',
    'reject_application sets the status to rejected'
);
select is(
    (select rejection_reason from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001'),
    'Website is down',
    'reject_application saves the reason'
);

-- --- 5. An admin edit on a rejected application keeps it rejected (the trigger ignores it) ---
reset role;
update public.school_applications set rejection_reason = 'Website is down, please fix the link'
where applicant_id = '00000000-0000-0000-0000-000000000001';

select is(
    (select status from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001'),
    'rejected',
    'an admin update keeps it rejected'
);

-- --- 6. Editing a rejected application resubmits it ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
update public.school_applications set website = 'https://testschool.dev'
where applicant_id = '00000000-0000-0000-0000-000000000001';

select is(
    (select status from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001'),
    'pending',
    'editing a rejected application resubmits it'
);

-- --- 7. A blank reason fails the table's check ---
set local request.jwt.claims = '{"sub": "00000000-0000-0001-9999-999999999999"}';
select throws_ok(
    $$ select public.reject_application((select id from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001'), '   ') $$,
    '23514', null,
    'reject_application fails with a blank reason'
);

select * from finish();
rollback;
