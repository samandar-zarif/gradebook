begin;

select plan(6);

-- --- Setup (as owner): two users --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'user1@example.com'),
    ('00000000-0000-0001-9999-999999999999', 'user2@example.com');

-- --- 1. User1 applies, and can't put status field in insert (default is pending) ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';

select throws_ok(
    $$ insert into public.school_applications (school_name, website, size, courses, notes, status)
    values ('Kodlab', 'https://kodlab.uz', '51-200', 'Frontend development courses', 'notes', 'approved') $$,
    '42501', null,
    'applicant cannot set status field in insert'
);

-- the real application passes and the insertion is used by the next tests
select lives_ok(
    $$
    insert into public.school_applications (school_name, website, size, courses, notes)
    values ('Kodlab', 'https://kodlab.uz', '51-200', 'Frontend development courses', 'notes'); 
    $$, 
    'applicant can insert their own application'
);

-- --- 2. User2 can't see User1's application ---
set local request.jwt.claims = '{"sub": "00000000-0000-0001-9999-999999999999"}';
select is(
    (select count(*)::int from public.school_applications),
    0,
    'user2 cannot see user1 application'
);

-- --- 3. User1 can't edit once it's in review ---
reset role;
update public.school_applications set status = 'in_review'
where applicant_id = '00000000-0000-0000-0000-000000000001';

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
update public.school_applications set school_name = 'Kodlab changed name'
where applicant_id = '00000000-0000-0000-0000-000000000001';

select is(
    (select school_name from public.school_applications
    where applicant_id = '00000000-0000-0000-0000-000000000001'),
    'Kodlab',
    'applicants cannot edit their application while in review'
);

-- --- 4. Editing a rejected application resubmits it ---
reset role;

update public.school_applications
set status = 'rejected', 
    rejection_reason = 'rejection reason'
where applicant_id = '00000000-0000-0000-0000-000000000001';

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
update public.school_applications set website = 'https://kodlab_changed.uz'
where applicant_id = '00000000-0000-0000-0000-000000000001';

select is(
    (select status from public.school_applications
    where applicant_id = '00000000-0000-0000-0000-000000000001'),
    'pending',
    'editing a rejected application resubmits it'
);

-- 5. An admin update keeps it rejected ---
reset role;
update public.school_applications
set status = 'rejected', 
    rejection_reason = 'rejection reason'
where applicant_id = '00000000-0000-0000-0000-000000000001';

update public.school_applications set rejection_reason = 'rejection reason update'
where applicant_id = '00000000-0000-0000-0000-000000000001';

select is(
    (select status from public.school_applications where applicant_id = '00000000-0000-0000-0000-000000000001'),
    'rejected',
    'an admin update keeps it rejected'
);

select * from finish();
rollback;