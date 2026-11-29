-- Rename the demo school from Kodlab to Test School, and its demo accounts from @kodlab.test to
-- @testschool.test, so the demo uses a generic name. Passwords don't change: the same accounts
-- sign in with their new emails. On a fresh database (before `npm run seed:demo`) this changes
-- nothing; the seed already uses the new names.
--
-- The school's application is renamed with it, so the platform admin's list matches the school.
-- Applications of other schools are left as they are.

update public.school_applications
set school_name = 'Test School', website = 'https://testschool.test'
where tenant_id in (select id from public.tenants where name = 'Kodlab');

update public.tenants
set name = 'Test School', website = 'https://testschool.test'
where name = 'Kodlab';

update public.school_members
set email = replace(email, '@kodlab.test', '@testschool.test')
where email like '%@kodlab.test';

-- Auth keeps the email twice: on the user, and in the email identity it signs in with
update auth.users
set email = replace(email, '@kodlab.test', '@testschool.test')
where email like '%@kodlab.test';

update auth.identities
set identity_data = jsonb_set(identity_data, '{email}',
        to_jsonb(replace(identity_data ->> 'email', '@kodlab.test', '@testschool.test')))
where provider = 'email'
  and identity_data ->> 'email' like '%@kodlab.test';

-- Auth's sign-in log names the accounts by email too
update auth.audit_log_entries
set payload = replace(payload::text, '@kodlab.test', '@testschool.test')::json
where payload::text like '%@kodlab.test%';

-- The nightly reset (20261126072125) restores the snapshot, school name included: retake it
-- under the new name, or the first reset would bring Kodlab back
select demo.take_snapshot() where exists (select from public.tenants where name = 'Test School');
