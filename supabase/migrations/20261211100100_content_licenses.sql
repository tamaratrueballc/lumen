-- LUMEN · Phase 1 · Content licences.
-- Every piece of content points at a licence. Content cannot be published (made active)
-- unless its licence has been verified by a person.

create type content.license_status as enum ('pending', 'verified');

create table content.content_licenses (
  id uuid primary key default gen_random_uuid(),
  -- Stable key used by import tools, e.g. 'bible.bsb'.
  source_key text not null unique check (source_key ~ '^[a-z0-9][a-z0-9._-]{1,63}$'),
  title text not null check (length(title) between 1 and 200),
  license_name text not null check (length(license_name) between 1 and 200),
  -- Page where the licence/terms are published (evidence).
  license_url text not null check (license_url ~ '^https://'),
  -- Where the content itself was obtained.
  source_url text not null check (source_url ~ '^https://'),
  attribution text,
  -- Restrictions that must be honoured in the app (e.g. "trademark: do not use the name if modified").
  conditions text,
  status content.license_status not null default 'pending',
  -- SHA-256 of the licence page as retrieved, so a later change can be detected.
  evidence_sha256 text check (evidence_sha256 ~ '^[0-9a-f]{64}$'),
  evidence_retrieved_at timestamptz,
  verified_by text,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_licenses_verified_has_reviewer check (
    status = 'pending' or (verified_by is not null and length(trim(verified_by)) > 0 and verified_at is not null)
  )
);

comment on table content.content_licenses is 'Licence register for every content source. status=verified only after a human review.';

create trigger content_licenses_set_updated_at
  before update on content.content_licenses
  for each row execute function ops.set_updated_at();

-- Raises if the given licence is not verified. Reused by every publishable content table.
create or replace function content.assert_license_verified(p_license_id uuid)
returns void
language plpgsql
stable
set search_path = ''
as $$
declare
  v_status content.license_status;
begin
  select status into v_status from content.content_licenses where id = p_license_id;
  if v_status is null then
    raise exception 'Content has no licence registered' using errcode = 'check_violation';
  end if;
  if v_status <> 'verified' then
    raise exception 'Cannot publish content whose licence is %', v_status
      using errcode = 'check_violation',
            hint = 'Verify the licence in content.content_licenses first.';
  end if;
end;
$$;

alter table content.content_licenses enable row level security;

-- Licences are public information (attribution), but only once verified.
create policy "Verified licences are public"
  on content.content_licenses for select
  to anon, authenticated
  using (status = 'verified');

grant select on content.content_licenses to anon, authenticated;
grant all on content.content_licenses to service_role;
