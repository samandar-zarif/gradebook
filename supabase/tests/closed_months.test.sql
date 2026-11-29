begin;

select plan(8);

-- Test School, Cohort 7: a TA with manage_lessons (default: assigned_courses).
-- October 2026 is closed (a row in closed_months); November is open (no row).
-- Every check below runs as the TA, who may manage these lessons, so only the
-- closed-month trigger can stop them.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000002', 'ta@testschool.example');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'Test School', 'https://testschool.example');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 2, '00000000-0000-0000-0000-000000000002', 'ta@testschool.example', 'Jasur', 'Aliyev');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-10-01', '2026-12-31');

insert into public.course_members (tenant_id, course_id, member_id) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000002');

insert into public.lessons (id, tenant_id, course_id, lesson_date, topic) values
    ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-10-20', 'HTML basics'),
    ('e0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-11-03', 'Flexbox');

-- Close October (as owner here; in the app only close_month inserts these rows)
insert into public.closed_months (tenant_id, course_id, month) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-10-01');

-- --- 1. A month is identified by its first day ---
select throws_ok(
    $$ insert into public.closed_months (tenant_id, course_id, month)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-11-15') $$,
    '23514', null,
    'a closed month must be stored as its first day'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';

-- --- 2. Nobody writes closed_months from the app (only close_month will) ---
select throws_ok(
    $$ insert into public.closed_months (tenant_id, course_id, month)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-11-01') $$,
    '42501', null,
    'closed_months cannot be written from the app'
);

-- --- 3-6. October's lesson is frozen: date, weight, delete ---
select throws_ok(
    $$ update public.lessons set weight = 2 where id = 'e0000000-0000-0000-0000-000000000001' $$,
    '23514', null,
    'the weight of a closed month''s lesson cannot change'
);
select throws_ok(
    $$ update public.lessons set lesson_date = '2026-11-10' where id = 'e0000000-0000-0000-0000-000000000001' $$,
    '23514', null,
    'a closed month''s lesson cannot be moved out of it'
);
select throws_ok(
    $$ delete from public.lessons where id = 'e0000000-0000-0000-0000-000000000001' $$,
    '23514', null,
    'a closed month''s lesson cannot be deleted'
);
select lives_ok(
    $$ update public.lessons set topic = 'HTML and CSS basics' where id = 'e0000000-0000-0000-0000-000000000001' $$,
    'the topic of a closed month''s lesson can still change (it changes no score)'
);

-- --- 7-8. Nothing is added to or moved into a closed month ---
select throws_ok(
    $$ insert into public.lessons (tenant_id, course_id, lesson_date)
       values ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', '2026-10-28') $$,
    '23514', null,
    'a lesson cannot be added to a closed month'
);
select throws_ok(
    $$ update public.lessons set lesson_date = '2026-10-30' where id = 'e0000000-0000-0000-0000-000000000002' $$,
    '23514', null,
    'an open month''s lesson cannot be moved into a closed month'
);

select * from finish();
rollback;
