-- Daily free unlock (D-32): someone without LUMEN Plus, signed in with a free account, may open
-- one song or one study text each day for free. The day is the person's own calendar day, sent
-- by the app and accepted only within one day of the server's date (time zones). One unlock per
-- day; it cannot be changed or removed by the user. Choices older than two days are deleted the
-- next time the person unlocks something. Additive migration.

create table private.daily_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  unlock_date date not null,
  item_kind text not null check (item_kind in ('song', 'study')),
  -- A song's uuid, or a study text's id from the app's content (e.g. "john-3-16-21").
  item_id text not null check (length(item_id) between 1 and 120 and item_id ~ '^[a-z0-9-]+$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, unlock_date)
);
create trigger daily_unlocks_set_updated_at before update on private.daily_unlocks
  for each row execute function ops.set_updated_at();
alter table private.daily_unlocks enable row level security;
create policy "Own rows: read" on private.daily_unlocks for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on private.daily_unlocks to authenticated;
grant all on private.daily_unlocks to service_role;

-- Uses today's unlock. Returns the unlock for that day: the new one, or the one already used
-- (so the app can say what was chosen). Members of LUMEN Plus do not need it.
create function private.unlock_today(p_date date, p_kind text, p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row private.daily_unlocks;
begin
  if v_uid is null then
    raise exception 'sign_in_required' using errcode = '28000';
  end if;
  if p_date is null or p_date not between current_date - 1 and current_date + 1 then
    raise exception 'invalid_date' using errcode = '22023';
  end if;
  if p_kind = 'song' and not exists (
    select 1 from content.songs s where s.id::text = p_item_id and s.status = 'published'
  ) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  -- Only the last days matter (one choice per day): older choices are not kept.
  delete from private.daily_unlocks where user_id = v_uid and unlock_date < current_date - 2;
  insert into private.daily_unlocks (user_id, unlock_date, item_kind, item_id)
    values (v_uid, p_date, p_kind, p_item_id)
    on conflict (user_id, unlock_date) do nothing;
  select * into v_row from private.daily_unlocks where user_id = v_uid and unlock_date = p_date;
  return jsonb_build_object('date', v_row.unlock_date, 'kind', v_row.item_kind, 'id', v_row.item_id);
end;
$$;
revoke all on function private.unlock_today(date, text, text) from public, anon;
grant execute on function private.unlock_today(date, text, text) to authenticated;

-- my_access() also lists the caller's recent unlocks (the app picks the one for its own day).
create or replace function ops.my_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select u.id, lower(u.email) as email, u.email_confirmed_at is not null as confirmed
      from auth.users u where u.id = (select auth.uid())
  ),
  store as (
    select e.store, e.period, e.expires_at from private.entitlements e, me
     where e.user_id = me.id and e.expires_at > now()
  ),
  invite as (
    select g.ends_on from ops.access_grants g, me
     where me.confirmed and g.email = me.email and (g.ends_on is null or g.ends_on >= current_date)
  ),
  admin as (select 1 from ops.admins a, me where a.user_id = me.id),
  unlocks as (
    select coalesce(jsonb_agg(jsonb_build_object('date', d.unlock_date, 'kind', d.item_kind, 'id', d.item_id)
                              order by d.unlock_date), '[]'::jsonb) as list
      from private.daily_unlocks d, me
     where d.user_id = me.id and d.unlock_date >= current_date - 1
  ),
  base as (
    select case
      when not exists (select 1 from me) then jsonb_build_object('premium', false, 'source', null)
      when exists (select 1 from admin) then jsonb_build_object('premium', true, 'source', 'admin')
      when exists (select 1 from store) then (
        select jsonb_build_object('premium', true, 'source', 'store', 'store', s.store,
                                  'trial', s.period = 'trial', 'expires_at', s.expires_at)
          from store s)
      when exists (select 1 from invite) then (
        select jsonb_build_object('premium', true, 'source', 'invitation', 'ends_on', i.ends_on)
          from invite i)
      else jsonb_build_object('premium', false, 'source', null)
    end as access
  )
  select base.access || jsonb_build_object('unlocks', unlocks.list) from base, unlocks;
$$;

-- The song function asks this for one song: free sample, LUMEN Plus, or unlocked today.
create function ops.can_play_song(p_song_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from content.songs s where s.id = p_song_id and s.status = 'published'
                   and s.free_sample)
      or (ops.my_access() ->> 'premium')::boolean
      or exists (select 1 from private.daily_unlocks d
                  where d.user_id = (select auth.uid()) and d.item_kind = 'song'
                    and d.item_id = p_song_id::text
                    and d.unlock_date between current_date - 1 and current_date + 1);
$$;
revoke all on function ops.can_play_song(uuid) from public;
grant execute on function ops.can_play_song(uuid) to anon, authenticated, service_role;

-- GDPR export: add the daily unlocks.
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
    'subscription', (select to_jsonb(e) from private.entitlements e where e.user_id = auth.uid()),
    'daily_unlocks', coalesce((select jsonb_agg(to_jsonb(d) order by d.unlock_date) from private.daily_unlocks d where d.user_id = auth.uid()), '[]'::jsonb),
    'access', ops.my_access()
  );
$$;
revoke execute on function private.export_my_data() from public, anon;
grant execute on function private.export_my_data() to authenticated;
