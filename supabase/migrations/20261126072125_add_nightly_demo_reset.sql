-- Nightly demo reset: every day at 00:00 UTC, the demo school (Test School) goes back to a snapshot,
-- so changes visitors make during the day don't pile up.
--
-- Only Test School's rows are reset. School applications, other schools, profiles, auth accounts and
-- the platform tables (actions, scopes, ceilings, platform admins) are left as they are.
--
-- The snapshot lives in the `demo` schema, which the Data API doesn't expose and which no
-- client role can use. demo.take_snapshot() replaces it with Test School's current rows; this
-- migration takes it once at the end, so on the hosted project it holds the data as it was when
-- this migration was pushed. Retake it after changing the demo data on purpose, or after a
-- migration that changes one of these tables (the reset fails, and changes nothing, while the
-- snapshot's columns no longer match).

create extension if not exists pg_cron;

create schema demo;
revoke all on schema demo from public, anon, authenticated;

-- Test School's tables, and how to pick its rows ($1 is its tenant id). invites has no tenant_id, so
-- it goes through school_members, and comes first: the reset deletes it before the members.
create function demo.tables(out name text, out filter text)
returns setof record
language sql
immutable
set search_path = ''
as $$
    values
        ('invites',            'member_id in (select id from public.school_members where tenant_id = $1)'),
        ('tenants',            'id = $1'),
        ('roles',              'tenant_id = $1'),
        ('role_permissions',   'tenant_id = $1'),
        ('school_members',     'tenant_id = $1'),
        ('courses',            'tenant_id = $1'),
        ('course_members',     'tenant_id = $1'),
        ('lessons',            'tenant_id = $1'),
        ('grades',             'tenant_id = $1'),
        ('grade_history',      'tenant_id = $1'),
        ('threshold_rules',    'tenant_id = $1'),
        ('closed_months',      'tenant_id = $1'),
        ('closed_month_bands', 'tenant_id = $1'),
        ('month_outcomes',     'tenant_id = $1')
$$;

-- Replace the snapshot with the school's current rows. Fails unless exactly one school has that name.
create function demo.take_snapshot(p_school text default 'Test School')
returns void
language plpgsql
set search_path = ''
as $$
declare
    v_tenant uuid;
    r record;
begin
    select id into strict v_tenant from public.tenants where name = p_school;

    for r in select * from demo.tables() loop
        execute format('drop table if exists demo.%I', r.name);
        execute format('create table demo.%1$I (like public.%1$I)', r.name);
        execute format('insert into demo.%1$I select * from public.%1$I where %2$s', r.name, r.filter)
            using v_tenant;
    end loop;
end;
$$;

-- Put the school back as the snapshot has it, in one transaction: if any step fails, nothing changes.
-- Triggers are off while it runs (session_replication_role = replica): the snapshot already holds
-- what they produced (default permissions and bands, grade history), and the closed-month locks
-- would refuse it. That also turns off foreign-key cascades, which is why every table is listed.
create function demo.reset()
returns void
language plpgsql
set search_path = ''
as $$
declare
    v_tenant uuid;
    v_columns text;
    r record;
begin
    if to_regclass('demo.tenants') is null then
        raise exception 'No demo snapshot yet: run select demo.take_snapshot()';
    end if;
    select id into strict v_tenant from demo.tenants;

    -- A SET statement, not set_config(): Supabase lets postgres change this setting only through SET
    set local session_replication_role = replica;

    for r in select * from demo.tables() loop
        execute format('delete from public.%I where %s', r.name, r.filter) using v_tenant;
    end loop;

    -- Columns by name, so a column a later migration adds makes this fail instead of shifting values
    for r in select * from demo.tables() loop
        select string_agg(quote_ident(a.attname), ', ' order by a.attnum) into v_columns
        from pg_catalog.pg_attribute a
        where a.attrelid = format('demo.%I', r.name)::regclass
          and a.attnum > 0
          and not a.attisdropped;

        execute format(
            'insert into public.%1$I (%2$s) overriding system value select %2$s from demo.%1$I',
            r.name, v_columns
        );
    end loop;

    -- SET LOCAL lasts until the transaction ends: turn triggers back on for whatever runs after
    set local session_replication_role = origin;
end;
$$;

revoke all on function demo.tables() from public, anon, authenticated;
revoke all on function demo.take_snapshot(text) from public, anon, authenticated;
revoke all on function demo.reset() from public, anon, authenticated;

select cron.schedule('reset-demo-school', '0 0 * * *', 'select demo.reset()');

-- Snapshot the demo school as it is now. A fresh local database has no Test School until
-- `npm run seed:demo`; take the snapshot there by hand if you want the reset locally. Where the
-- school still has its old name, 20261129070636 renames it and takes the snapshot instead.
select demo.take_snapshot() where exists (select from public.tenants where name = 'Test School');
