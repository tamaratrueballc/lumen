-- End-to-end encrypted journal (D-35). Optional and free. When a person turns it on, the app
-- encrypts each entry on their device; the server stores only `sealed` text it cannot read,
-- and the journal key wrapped with their passphrase and with their recovery code (neither of
-- which ever reaches the server). Additive: a new table, a new column, and the body check
-- widened so an entry is either plain (title, body) or sealed (sealed only).

create table private.journal_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  version smallint not null default 1 check (version = 1),
  kdf_n integer not null check (kdf_n between 1024 and 1048576),
  pass_salt text not null check (length(pass_salt) between 16 and 64),
  pass_wrapped text not null check (length(pass_wrapped) between 40 and 200),
  recovery_salt text not null check (length(recovery_salt) between 16 and 64),
  recovery_wrapped text not null check (length(recovery_wrapped) between 40 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger journal_keys_set_updated_at before update on private.journal_keys
  for each row execute function ops.set_updated_at();
alter table private.journal_keys enable row level security;
create policy "Own rows: read" on private.journal_keys for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Own rows: insert" on private.journal_keys for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Own rows: update" on private.journal_keys for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own rows: delete" on private.journal_keys for delete to authenticated
  using ((select auth.uid()) = user_id);
grant select, insert, update, delete on private.journal_keys to authenticated;
grant all on private.journal_keys to service_role;

alter table private.journal_entries add column sealed text
  check (sealed is null or (sealed like 'v1.%' and length(sealed) between 60 and 120000));
alter table private.journal_entries alter column body drop not null;
alter table private.journal_entries drop constraint journal_entries_body_check;
alter table private.journal_entries add constraint journal_entries_body_check check (
  (sealed is null and body is not null and length(body) between 1 and 20000)
  or (sealed is not null and body is null and title is null)
);

-- GDPR export: add the wrapped keys (still unreadable without the passphrase or code).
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
    'journal', coalesce((select jsonb_agg(to_jsonb(j) order by j.entry_date, j.created_at) from private.journal_entries j where j.user_id = auth.uid()), '[]'::jsonb),
    'journal_key', (select to_jsonb(k) from private.journal_keys k where k.user_id = auth.uid()),
    'reading_progress', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at) from private.reading_progress r where r.user_id = auth.uid()), '[]'::jsonb),
    'journey_progress', coalesce((select jsonb_agg(to_jsonb(g) order by g.journey, g.day) from private.journey_progress g where g.user_id = auth.uid()), '[]'::jsonb),
    'subscription', (select to_jsonb(e) from private.entitlements e where e.user_id = auth.uid()),
    'daily_unlocks', coalesce((select jsonb_agg(to_jsonb(d) order by d.unlock_date) from private.daily_unlocks d where d.user_id = auth.uid()), '[]'::jsonb),
    'access', ops.my_access()
  );
$$;
revoke execute on function private.export_my_data() from public, anon;
grant execute on function private.export_my_data() to authenticated;
