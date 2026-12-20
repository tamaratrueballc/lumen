-- Psalms journey (D-34): which of the 150 days a person has finished, so their progress follows
-- them to a new phone. Only the day and the date; what they write goes in their journal, as
-- before. Own rows only. Additive migration.

create table private.journey_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  journey text not null default 'psalms' check (journey in ('psalms')),
  day smallint not null check (day between 1 and 150),
  completed_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, journey, day)
);
create trigger journey_progress_set_updated_at before update on private.journey_progress
  for each row execute function ops.set_updated_at();
alter table private.journey_progress enable row level security;
create policy "Own rows: read" on private.journey_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Own rows: insert" on private.journey_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Own rows: update" on private.journey_progress for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own rows: delete" on private.journey_progress for delete to authenticated
  using ((select auth.uid()) = user_id);
grant select, insert, update, delete on private.journey_progress to authenticated;
grant all on private.journey_progress to service_role;

-- GDPR export: add the journey progress.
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
    'reading_progress', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at) from private.reading_progress r where r.user_id = auth.uid()), '[]'::jsonb),
    'journey_progress', coalesce((select jsonb_agg(to_jsonb(g) order by g.journey, g.day) from private.journey_progress g where g.user_id = auth.uid()), '[]'::jsonb),
    'subscription', (select to_jsonb(e) from private.entitlements e where e.user_id = auth.uid()),
    'daily_unlocks', coalesce((select jsonb_agg(to_jsonb(d) order by d.unlock_date) from private.daily_unlocks d where d.user_id = auth.uid()), '[]'::jsonb),
    'access', ops.my_access()
  );
$$;
revoke execute on function private.export_my_data() from public, anon;
grant execute on function private.export_my_data() to authenticated;
