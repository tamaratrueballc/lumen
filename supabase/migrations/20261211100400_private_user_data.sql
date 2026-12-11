-- LUMEN · Phase 1 · Private user data.
-- Data minimisation: no names required, no country, no analytics. Every table is
-- owned by one user (user_id) and protected by RLS. Deleting the auth user deletes
-- everything (on delete cascade).
-- Bible-related rows store book/chapter/verse, never a translation id, so they
-- survive a change of translation.

create table private.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or length(display_name) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  translation_code text not null default 'BSB' references content.bible_translations (code) on update cascade,
  reading_font_size smallint not null default 20 check (reading_font_size between 16 and 32),
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  locale text not null default 'en' check (locale in ('en', 'es')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Append-only consent log (GDPR art. 7: be able to demonstrate consent).
create table private.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  consent_type text not null check (consent_type in ('terms', 'privacy_policy', 'marketing_email')),
  document_version text not null check (length(document_version) between 1 and 40),
  granted boolean not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_consents_user_idx on private.user_consents (user_id, consent_type, created_at desc);

create table private.bible_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  book_code text not null references content.canonical_books (book_code),
  chapter smallint not null check (chapter > 0),
  verse smallint check (verse > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One bookmark per verse, and one per whole chapter (verse null).
create unique index bible_bookmarks_unique_verse on private.bible_bookmarks (user_id, book_code, chapter, verse)
  where verse is not null;
create unique index bible_bookmarks_unique_chapter on private.bible_bookmarks (user_id, book_code, chapter)
  where verse is null;

create table private.bible_highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  book_code text not null references content.canonical_books (book_code),
  chapter smallint not null check (chapter > 0),
  verse smallint not null check (verse > 0),
  color text not null default 'gold' check (color in ('gold', 'sage', 'rose', 'sky')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, book_code, chapter, verse)
);

create table private.bible_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  book_code text not null references content.canonical_books (book_code),
  chapter smallint not null check (chapter > 0),
  start_verse smallint not null check (start_verse > 0),
  end_verse smallint not null check (end_verse > 0),
  body text not null check (length(body) between 1 and 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bible_notes_range check (end_verse >= start_verse)
);
create index bible_notes_user_ref_idx on private.bible_notes (user_id, book_code, chapter);

create table private.reading_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  book_code text not null references content.canonical_books (book_code),
  chapter smallint not null check (chapter > 0),
  last_verse smallint check (last_verse > 0),
  completed_at timestamptz,
  last_read_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, book_code, chapter)
);

-- updated_at triggers
create trigger profiles_set_updated_at before update on private.profiles
  for each row execute function ops.set_updated_at();
create trigger user_settings_set_updated_at before update on private.user_settings
  for each row execute function ops.set_updated_at();
create trigger user_consents_set_updated_at before update on private.user_consents
  for each row execute function ops.set_updated_at();
create trigger bible_bookmarks_set_updated_at before update on private.bible_bookmarks
  for each row execute function ops.set_updated_at();
create trigger bible_highlights_set_updated_at before update on private.bible_highlights
  for each row execute function ops.set_updated_at();
create trigger bible_notes_set_updated_at before update on private.bible_notes
  for each row execute function ops.set_updated_at();
create trigger reading_progress_set_updated_at before update on private.reading_progress
  for each row execute function ops.set_updated_at();

-- Row Level Security: each user only ever sees and changes their own rows.
alter table private.profiles enable row level security;
alter table private.user_settings enable row level security;
alter table private.user_consents enable row level security;
alter table private.bible_bookmarks enable row level security;
alter table private.bible_highlights enable row level security;
alter table private.bible_notes enable row level security;
alter table private.reading_progress enable row level security;

create policy "Own profile: read" on private.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "Own profile: update" on private.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Own settings: read" on private.user_settings for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Own settings: insert" on private.user_settings for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Own settings: update" on private.user_settings for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Consents: users may read and add their own; the log is never edited or deleted by clients.
create policy "Own consents: read" on private.user_consents for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Own consents: insert" on private.user_consents for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Full CRUD on own rows for the Bible tables.
do $$
declare
  t text;
begin
  foreach t in array array['bible_bookmarks', 'bible_highlights', 'bible_notes', 'reading_progress'] loop
    execute format('create policy "Own rows: read" on private.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "Own rows: insert" on private.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "Own rows: update" on private.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "Own rows: delete" on private.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end;
$$;

grant select, update on private.profiles to authenticated;
grant select, insert, update on private.user_settings to authenticated;
grant select, insert on private.user_consents to authenticated;
grant select, insert, update, delete on private.bible_bookmarks, private.bible_highlights,
  private.bible_notes, private.reading_progress to authenticated;
grant all on all tables in schema private to service_role;

-- New auth user → profile + default settings + consent log.
-- No personal data is copied from auth.users. Consents given on the sign-up form arrive in
-- the sign-up metadata ({"consents": {"terms": "<version>", "privacy_policy": "<version>"}})
-- because, with email confirmation on, the client has no session yet to write them itself.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_consents jsonb := new.raw_user_meta_data -> 'consents';
  v_type text;
begin
  insert into private.profiles (id) values (new.id);
  insert into private.user_settings (user_id) values (new.id);
  if jsonb_typeof(v_consents) = 'object' then
    foreach v_type in array array['terms', 'privacy_policy', 'marketing_email'] loop
      if jsonb_typeof(v_consents -> v_type) = 'string' and length(v_consents ->> v_type) between 1 and 40 then
        insert into private.user_consents (user_id, consent_type, document_version, granted)
        values (new.id, v_type, v_consents ->> v_type, true);
      end if;
    end loop;
  end if;
  return new;
end;
$$;
revoke execute on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- GDPR art. 15/20: export everything stored about the calling user, as JSON.
-- SECURITY INVOKER: RLS guarantees only the caller's rows are returned.
create or replace function private.export_my_data()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'exported_at', now(),
    'user_id', auth.uid(),
    'profile', (select to_jsonb(p) from private.profiles p where p.id = auth.uid()),
    'settings', (select to_jsonb(s) from private.user_settings s where s.user_id = auth.uid()),
    'consents', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from private.user_consents c where c.user_id = auth.uid()), '[]'::jsonb),
    'bookmarks', coalesce((select jsonb_agg(to_jsonb(b) order by b.created_at) from private.bible_bookmarks b where b.user_id = auth.uid()), '[]'::jsonb),
    'highlights', coalesce((select jsonb_agg(to_jsonb(h) order by h.created_at) from private.bible_highlights h where h.user_id = auth.uid()), '[]'::jsonb),
    'notes', coalesce((select jsonb_agg(to_jsonb(n) order by n.created_at) from private.bible_notes n where n.user_id = auth.uid()), '[]'::jsonb),
    'reading_progress', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at) from private.reading_progress r where r.user_id = auth.uid()), '[]'::jsonb)
  );
$$;
revoke execute on function private.export_my_data() from public, anon;
grant execute on function private.export_my_data() to authenticated;

-- GDPR art. 17: the calling user deletes their own account. Cascades to all private data.
create or replace function private.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = 'insufficient_privilege';
  end if;
  delete from auth.users where id = v_uid;
end;
$$;
revoke execute on function private.delete_my_account() from public, anon;
grant execute on function private.delete_my_account() to authenticated;
