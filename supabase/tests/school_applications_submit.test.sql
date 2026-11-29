begin;

select plan(4);

-- user1 applies for a school, user2 is another signed-in user.

-- --- Setup (as owner): two users --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'user1@example.com'),
    ('00000000-0000-0001-9999-999999999999', 'user2@example.com');

-- --- 1. The applicant can't put status in the insert (it defaults to pending) ---
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';

select throws_ok(
    $$ insert into public.school_applications (school_name, website, size, courses, notes, status)
    values ('Test School', 'https://testschool.example', '51-200', 'Frontend development courses', 'notes', 'approved') $$,
    '42501', null,
    'applicant cannot set status field in insert'
);

-- --- 2. The real application ---
select lives_ok(
    $$
    insert into public.school_applications (school_name, website, size, courses, notes)
    values ('Test School', 'https://testschool.example', '51-200', 'Frontend development courses', 'notes');
    $$,
    'applicant can insert their own application'
);

-- --- 3. Other users can't see it ---
set local request.jwt.claims = '{"sub": "00000000-0000-0001-9999-999999999999"}';
select is(
    (select count(*)::int from public.school_applications),
    0,
    'user2 cannot see user1 application'
);

-- --- 4. A submitted (pending) application is locked ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
update public.school_applications set school_name = 'Test School changed name'
where applicant_id = '00000000-0000-0000-0000-000000000001';  -- RLS hides the row: 0 rows, no error

select is(
    (select school_name from public.school_applications
    where applicant_id = '00000000-0000-0000-0000-000000000001'),
    'Test School',
    'applicant cannot edit a pending application'
);

select * from finish();
rollback;
