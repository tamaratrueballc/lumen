-- Private journal: free-form entries that only their author can read (CLAUDE.md rule 6:
-- "diario privado por defecto"). Additive migration; export_my_data gains a "journal" key.

create table private.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Device-generated id, so a retried upload never creates a second copy.
  client_id text not null check (length(client_id) between 8 and 64),
  title text check (title is null or length(title) between 1 and 120),
  body text not null check (length(body) between 1 and 20000),
  entry_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index journal_entries_user_date_idx on private.journal_entries (user_id, entry_date desc);

create trigger journal_entries_set_updated_at before update on private.journal_entries
  for each row execute function ops.set_updated_at();

alter table private.journal_entries enable row level security;
create policy "Own rows: read" on private.journal_entries for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Own rows: insert" on private.journal_entries for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Own rows: update" on private.journal_entries for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own rows: delete" on private.journal_entries for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on private.journal_entries to authenticated;
grant all on private.journal_entries to service_role;

-- GDPR art. 15/20: same export as before, plus the journal.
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
    'reading_progress', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at) from private.reading_progress r where r.user_id = auth.uid()), '[]'::jsonb)
  );
$$;
revoke execute on function private.export_my_data() from public, anon;
grant execute on function private.export_my_data() to authenticated;
