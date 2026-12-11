-- ============================================================================
-- DEMO DATA — LOCAL DEVELOPMENT ONLY. NEVER RUN IN PRODUCTION.
-- `supabase db reset` loads this file locally; `supabase db push` does not send it
-- to a hosted project unless --include-seed is passed (don't).
-- Everything here is tagged `demo` so it can be found and removed.
-- ============================================================================

do $$
begin
  if exists (select 1 from ops.app_configuration where key = 'environment' and value = '"production"') then
    raise exception 'Refusing to load demo seed into a production database';
  end if;
end;
$$;

insert into ops.app_configuration (key, value, is_public, description) values
  ('demo.enabled', 'true', true, 'DEMO: marks this database as a development database with demo data.'),
  ('demo.today_message', '"DEMO — content for the Today screen arrives in Phase 3."', true, 'DEMO: placeholder value for local testing.')
on conflict (key) do nothing;
