-- Structural guarantees that must hold for every table, now and in future migrations.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(9);

select is(
  (select array_agg(format('%I.%I', schemaname, tablename) order by 1)
     from pg_tables where schemaname in ('content', 'private', 'ops') and not rowsecurity),
  null,
  'Row Level Security is enabled on every table in content, private and ops'
);

select is(
  (select array_agg(format('%I.%I', t.schemaname, t.tablename) order by 1)
     from pg_tables t
    where t.schemaname in ('content', 'private', 'ops')
      and not exists (select 1 from pg_policies p where p.schemaname = t.schemaname and p.tablename = t.tablename)),
  null,
  'Every table has at least one RLS policy'
);

select is(
  (select array_agg(distinct format('%I.%I', table_schema, table_name))
     from information_schema.role_table_grants
    where grantee = 'anon' and table_schema = 'private'),
  null,
  'anon has no privileges at all on private tables'
);

select is(
  (select array_agg(distinct format('%I.%I(%s)', table_schema, table_name, privilege_type))
     from information_schema.role_table_grants
    where grantee in ('anon', 'authenticated') and table_schema in ('content', 'ops')
      and privilege_type <> 'SELECT'
      -- Admin-panel tables (D-28, D-39, D-41): authenticated may write, but every write policy requires ops.is_admin().
      and not (grantee = 'authenticated' and (
               (table_schema = 'content' and table_name in ('songs', 'song_passages', 'song_cues', 'daily_texts'))
               or (table_schema = 'ops' and table_name in ('access_grants', 'content_reviews'))))),
  null,
  'App roles can only read content and ops (writes are for the service role, or admins via RLS)'
);

select is(
  (select array_agg(format('%I.%I', c.table_schema, c.table_name) order by 1)
     from information_schema.tables c
    where c.table_schema in ('content', 'private', 'ops') and c.table_type = 'BASE TABLE'
      and not exists (
        select 1 from information_schema.key_column_usage k
        join information_schema.table_constraints tc
          on tc.constraint_name = k.constraint_name and tc.table_schema = k.table_schema
        join information_schema.columns col
          on col.table_schema = k.table_schema and col.table_name = k.table_name and col.column_name = k.column_name
        where tc.constraint_type = 'PRIMARY KEY' and k.table_schema = c.table_schema
          and k.table_name = c.table_name and col.data_type = 'uuid')),
  null,
  'Every table has a UUID primary key'
);

select is(
  (select array_agg(format('%I.%I', t.table_schema, t.table_name) order by 1)
     from information_schema.tables t
    where t.table_schema in ('content', 'private', 'ops') and t.table_type = 'BASE TABLE'
      and (select count(*) from information_schema.columns c
            where c.table_schema = t.table_schema and c.table_name = t.table_name
              and c.column_name in ('created_at', 'updated_at')) <> 2),
  null,
  'Every table has created_at and updated_at'
);

select is(
  (select array_agg(format('%I.%I', t.table_schema, t.table_name) order by 1)
     from information_schema.tables t
    where t.table_schema in ('content', 'private', 'ops') and t.table_type = 'BASE TABLE'
      and not exists (
        select 1 from pg_trigger tg
        join pg_class cl on cl.oid = tg.tgrelid
        join pg_namespace n on n.oid = cl.relnamespace
        join pg_proc p on p.oid = tg.tgfoid
        where n.nspname = t.table_schema and cl.relname = t.table_name and p.proname = 'set_updated_at')),
  null,
  'Every table keeps updated_at current with a trigger'
);

select is(
  (select array_agg(p.proname::text order by 1)
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('content', 'private', 'ops') and p.prosecdef
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%')),
  null,
  'Every SECURITY DEFINER function pins its search_path'
);

select is(
  (select array_agg(format('%I.%I:%s', schemaname, tablename, policyname) order by 1)
     from pg_policies
    where ((schemaname = 'content' and tablename in ('songs', 'song_passages', 'song_cues', 'daily_texts'))
           or (schemaname = 'ops' and tablename = 'access_grants'))
      and cmd in ('INSERT', 'UPDATE', 'DELETE')
      and coalesce(qual, '') || coalesce(with_check, '') not like '%is_admin()%'),
  null,
  'Every write policy on admin-panel tables requires ops.is_admin()'
);

select * from finish();
rollback;
