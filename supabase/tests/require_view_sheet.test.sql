begin;

select plan(5);

-- Test School, Cohort 7: the head, a TA on the course (edit_grades = assigned_courses) and Ali.
-- The scenario found by hand: the head sets the TA's view_sheet to none but leaves edit_grades.
-- The TA could still save grades they could no longer see. Now every course action needs view_sheet.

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
    ('c0000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000001', 'Cohort 7', '2026-01-01', '2099-12-31');

insert into public.course_members (tenant_id, course_id, member_id) values
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000002'),
    ('aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'd0000000-0000-0000-0000-000000000003');

insert into public.lessons (id, tenant_id, course_id, lesson_date) values
    ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', current_date);

-- The head hides the sheet from TAs, but leaves edit_grades at assigned_courses
update public.role_permissions set scope = 'none'
where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'view_sheet';

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';

-- --- 1-2. Without view_sheet, edit_grades does nothing ---
select is(
    public.has_permission('edit_grades', 'c0000000-0000-0000-0000-000000000007'),
    false,
    'edit_grades without view_sheet is no permission at all'
);
select throws_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 99}]') $$,
    '42501', null,
    'a TA who can''t see the sheet can''t save grades into it'
);

-- --- 3-4. With view_sheet back, the same save works ---
reset role;
update public.role_permissions set scope = 'assigned_courses'
where tenant_id = 'aaaaaaaa-0000-0000-0000-000000000001' and role_id = 2 and action = 'view_sheet';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';

select lives_ok(
    $$ select public.save_grades('c0000000-0000-0000-0000-000000000007',
         '[{"lesson_id": "e0000000-0000-0000-0000-000000000001", "member_id": "d0000000-0000-0000-0000-000000000003", "score": 99}]') $$,
    'with view_sheet back, the TA saves'
);
select is(
    public.has_permission('view_sheet', 'c0000000-0000-0000-0000-000000000007'),
    true,
    'view_sheet itself is unchanged (no requirement on itself)'
);

-- --- 5. The head is not affected ---
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
select is(
    public.has_permission('close_month', 'c0000000-0000-0000-0000-000000000007'),
    true,
    'the head can still do everything'
);

select * from finish();
rollback;
