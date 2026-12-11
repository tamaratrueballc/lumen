-- LUMEN · Phase 1 · App configuration.

create table ops.app_configuration (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_.]{1,63}$'),
  value jsonb not null,
  -- Only public rows are readable by the app. Never store secrets here.
  is_public boolean not null default false,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger app_configuration_set_updated_at before update on ops.app_configuration
  for each row execute function ops.set_updated_at();

alter table ops.app_configuration enable row level security;

create policy "Public configuration is readable" on ops.app_configuration
  for select to anon, authenticated using (is_public);

grant select on ops.app_configuration to anon, authenticated;
grant all on ops.app_configuration to service_role;

-- Real defaults (not demo data).
insert into ops.app_configuration (key, value, is_public, description) values
  ('auth.providers', '{"email": true, "apple": false, "google": false}', true,
   'Sign-in methods offered by the app. Apple/Google stay off until the developer accounts exist.'),
  ('bible.default_translation', '"BSB"', true, 'Default translation, and fallback when a translation is not allowed in a country.'),
  ('legal.document_versions', '{"terms": "draft-0", "privacy_policy": "draft-0"}', true,
   'Current versions of legal documents recorded in private.user_consents.');
