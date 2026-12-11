-- LUMEN · Phase 1 · Foundation: schemas, extensions, shared helpers.
-- Schemas:
--   content  public & editorial content (Bible text, licences). Readable by everyone, written only by tools.
--   private  user data. RLS: every user sees only their own rows.
--   ops      configuration and administration.

create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;

create schema if not exists content;
create schema if not exists private;
create schema if not exists ops;

comment on schema content is 'Public and editorial content. Read-only for app users; written by import/editorial tools with the service role.';
comment on schema private is 'Per-user data. Row Level Security restricts every row to its owner.';
comment on schema ops is 'Configuration and administration.';

grant usage on schema content to anon, authenticated, service_role;
grant usage on schema private to authenticated, service_role;
grant usage on schema ops to anon, authenticated, service_role;
grant usage on schema extensions to anon, authenticated, service_role;

-- Nothing in these schemas is readable unless explicitly granted below / in later migrations.
alter default privileges in schema content revoke all on tables from public;
alter default privileges in schema private revoke all on tables from public;
alter default privileges in schema ops revoke all on tables from public;
alter default privileges in schema content revoke execute on functions from public;
alter default privileges in schema private revoke execute on functions from public;
alter default privileges in schema ops revoke execute on functions from public;

-- Keeps updated_at current on every UPDATE.
create or replace function ops.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- English full-text search that ignores accents ("Naomi" matches "Naomí").
create text search configuration content.english_unaccent (copy = pg_catalog.english);
alter text search configuration content.english_unaccent
  alter mapping for hword, hword_part, word with extensions.unaccent, english_stem;
