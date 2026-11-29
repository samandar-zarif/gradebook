begin;

select plan(14);

-- A demo school with one course, a TA, Ali and a grade, snapshotted; then a day of changes
-- (a November grade entered, a course and a custom role added, the website edited).
-- demo.reset() must put the school back exactly, and leave another school and the
-- applications alone. Ids are this file's own, so it runs next to the demo seed's Test School.

-- --- Setup (as owner) --------
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-0000000000d1', 'ta@demo.test'),
    ('00000000-0000-0000-0000-0000000000d2', 'ali@demo.test'),
    ('00000000-0000-0000-0000-0000000000d3', 'applicant@demo.test');

insert into public.tenants (id, name, website) values
    ('aaaaaaaa-0000-0000-0000-0000000000d1', 'Demo Reset School', 'https://demo.test'),
    ('aaaaaaaa-0000-0000-0000-0000000000d2', 'Other Reset School', 'https://other.test');

insert into public.school_members (id, tenant_id, role_id, user_id, email, first_name, last_name) values
    ('d0000000-0000-0000-0000-0000000000d1', 'aaaaaaaa-0000-0000-0000-0000000000d1', 2, '00000000-0000-0000-0000-0000000000d1', 'ta@demo.test', 'Jasur', 'Aliyev'),
    ('d0000000-0000-0000-0000-0000000000d2', 'aaaaaaaa-0000-0000-0000-0000000000d1', 3, '00000000-0000-0000-0000-0000000000d2', 'ali@demo.test', 'Ali', 'Karimov');

insert into public.courses (id, tenant_id, name, starts_on, ends_on) values
    ('c0000000-0000-0000-0000-0000000000d1', 'aaaaaaaa-0000-0000-0000-0000000000d1', 'Cohort 1', '2026-10-01', '2026-12-31');

insert into public.course_members (tenant_id, course_id, member_id) values
    ('aaaaaaaa-0000-0000-0000-0000000000d1', 'c0000000-0000-0000-0000-0000000000d1', 'd0000000-0000-0000-0000-0000000000d1'),
    ('aaaaaaaa-0000-0000-0000-0000000000d1', 'c0000000-0000-0000-0000-0000000000d1', 'd0000000-0000-0000-0000-0000000000d2');

insert into public.lessons (id, tenant_id, course_id, lesson_date) values
    ('e0000000-0000-0000-0000-0000000000d1', 'aaaaaaaa-0000-0000-0000-0000000000d1', 'c0000000-0000-0000-0000-0000000000d1', '2026-10-20'),
    ('e0000000-0000-0000-0000-0000000000d2', 'aaaaaaaa-0000-0000-0000-0000000000d1', 'c0000000-0000-0000-0000-0000000000d1', '2026-11-03');

insert into public.grades (tenant_id, course_id, lesson_id, member_id, score) values
    ('aaaaaaaa-0000-0000-0000-0000000000d1', 'c0000000-0000-0000-0000-0000000000d1',
     'e0000000-0000-0000-0000-0000000000d1', 'd0000000-0000-0000-0000-0000000000d2', 70);

-- October is closed, so its grade and lesson are locked by triggers the reset must get past
insert into public.closed_months (tenant_id, course_id, month) values
    ('aaaaaaaa-0000-0000-0000-0000000000d1', 'c0000000-0000-0000-0000-0000000000d1', '2026-10-01');

insert into public.school_applications (applicant_id, school_name, website, size, courses)
values ('00000000-0000-0000-0000-0000000000d3', 'Applicant School', 'https://applicant.test', '1-50', 'Frontend and Python evening courses');

-- The school's rows, one fingerprint per table, to compare before the changes and after the reset
create function pg_temp.fingerprint(p_tenant uuid) returns text language plpgsql as $$
declare
    r record;
    v_md5 text;
    v_all text := '';
begin
    for r in select * from demo.tables() loop
        execute format('select md5(coalesce(string_agg(x::text, ''|'' order by x::text), '''')) from public.%I x where %s', r.name, r.filter)
            into v_md5 using p_tenant;
        v_all := v_all || r.name || '=' || v_md5 || ' ';
    end loop;
    return v_all;
end;
$$;

-- --- 1-3. No client can reach the reset --------
select ok(not has_schema_privilege('anon', 'demo', 'usage'), 'anon cannot use the demo schema');
select ok(not has_schema_privilege('authenticated', 'demo', 'usage'), 'authenticated cannot use the demo schema');
select ok(not has_function_privilege('authenticated', 'demo.reset()', 'execute'), 'authenticated cannot run the reset');

-- --- 4. The snapshot needs exactly one school by that name --------
select throws_ok($$ select demo.take_snapshot('No Such School') $$, 'P0002', null, 'no school by that name: no snapshot');

-- --- 5. With no snapshot, the reset refuses instead of emptying anything --------
drop table if exists demo.tenants;
select throws_ok($$ select demo.reset() $$, 'P0001', 'No demo snapshot yet: run select demo.take_snapshot()', 'no snapshot: the reset refuses');

select demo.take_snapshot('Demo Reset School');
create temp table snapshot as select pg_temp.fingerprint('aaaaaaaa-0000-0000-0000-0000000000d1') as fp;
create temp table history_before as select count(*) as n from public.grade_history where tenant_id = 'aaaaaaaa-0000-0000-0000-0000000000d1';
create temp table others_before as
    select (select count(*) from public.role_permissions where tenant_id = 'aaaaaaaa-0000-0000-0000-0000000000d2') as perms,
           (select md5(string_agg(a::text, '|' order by a::text)) from public.school_applications a) as apps;

-- --- A day of changes (triggers on, as in the app) --------
insert into public.grades (tenant_id, course_id, lesson_id, member_id, score) values
    ('aaaaaaaa-0000-0000-0000-0000000000d1', 'c0000000-0000-0000-0000-0000000000d1',
     'e0000000-0000-0000-0000-0000000000d2', 'd0000000-0000-0000-0000-0000000000d2', 88);
insert into public.courses (tenant_id, name, starts_on, ends_on) values
    ('aaaaaaaa-0000-0000-0000-0000000000d1', 'Visitor course', '2026-11-01', '2026-12-31');
insert into public.roles (tenant_id, name, kind) values
    ('aaaaaaaa-0000-0000-0000-0000000000d1', 'Visitor role', 'staff');
update public.tenants set website = 'https://changed.test' where id = 'aaaaaaaa-0000-0000-0000-0000000000d1';

-- --- 6. --------
select isnt(pg_temp.fingerprint('aaaaaaaa-0000-0000-0000-0000000000d1'), (select fp from snapshot), 'the day changed the school');

-- --- 7-14. The reset puts the school back, and only the school --------
select lives_ok($$ select demo.reset() $$, 'the reset runs');
select is(pg_temp.fingerprint('aaaaaaaa-0000-0000-0000-0000000000d1'), (select fp from snapshot), 'every table of the school matches the snapshot');
select is((select count(*) from public.grade_history where tenant_id = 'aaaaaaaa-0000-0000-0000-0000000000d1'), (select n from history_before),
    'grade history is the snapshot''s: the restore logged nothing');
select is((select count(*) from public.courses where name = 'Visitor course'), 0::bigint, 'the added course is gone');
select is((select count(*) from public.role_permissions where tenant_id = 'aaaaaaaa-0000-0000-0000-0000000000d1'),
    (select count(*) from demo.role_permissions), 'permissions are the snapshot''s: no defaults added on top');
select is((select count(*) from public.role_permissions where tenant_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'), (select perms from others_before),
    'another school is untouched');
select is((select md5(string_agg(a::text, '|' order by a::text)) from public.school_applications a), (select apps from others_before),
    'applications are untouched');
select is(current_setting('session_replication_role'), 'origin', 'triggers are back on after the reset');

select * from finish();
rollback;
