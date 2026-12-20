-- My lists (D-37): songs and verses in the order a person chose, so their lists follow them to
-- a new phone. A verse is kept by reference (book, chapter, verse), never its text; a song by
-- its id. The app writes the whole list each time (last change wins). Own rows only.
-- Additive migration.

create table private.user_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  items jsonb not null default '[]'::jsonb
    check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 200
      and pg_column_size(items) <= 32768),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_lists_user_id_idx on private.user_lists (user_id);
create trigger user_lists_set_updated_at before update on private.user_lists
  for each row execute function ops.set_updated_at();

-- At most 50 lists each.
create function private.user_lists_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from private.user_lists where user_id = new.user_id) >= 50 then
    raise exception 'too many lists' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke execute on function private.user_lists_limit() from public, anon, authenticated;
create trigger user_lists_limit before insert on private.user_lists
  for each row execute function private.user_lists_limit();

alter table private.user_lists enable row level security;
create policy "Own rows: read" on private.user_lists for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Own rows: insert" on private.user_lists for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Own rows: update" on private.user_lists for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own rows: delete" on private.user_lists for delete to authenticated
  using ((select auth.uid()) = user_id);
grant select, insert, update, delete on private.user_lists to authenticated;
grant all on private.user_lists to service_role;

-- GDPR export: add the lists.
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
    'lists', coalesce((select jsonb_agg(to_jsonb(l) order by l.created_at) from private.user_lists l where l.user_id = auth.uid()), '[]'::jsonb),
    'journey_progress', coalesce((select jsonb_agg(to_jsonb(g) order by g.journey, g.day) from private.journey_progress g where g.user_id = auth.uid()), '[]'::jsonb),
    'subscription', (select to_jsonb(e) from private.entitlements e where e.user_id = auth.uid()),
    'daily_unlocks', coalesce((select jsonb_agg(to_jsonb(d) order by d.unlock_date) from private.daily_unlocks d where d.user_id = auth.uid()), '[]'::jsonb),
    'access', ops.my_access()
  );
$$;
revoke execute on function private.export_my_data() from public, anon;
grant execute on function private.export_my_data() to authenticated;
