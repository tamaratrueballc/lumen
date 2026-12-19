-- Phase 5 (D-30): who may use the paid part of LUMEN. Reading the Bible, searching, highlights,
-- notes and the journal stay free for everyone; songs, explanations and the devotional archive
-- are for subscribers. Access comes from a store subscription (written later by the
-- RevenueCat webhook, service role only), from an invitation the owner gives in the admin
-- panel, or from being an admin. Additive migration.

-- Store subscriptions: one row per user, kept up to date by the server. Users only read theirs.
create table private.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  store text not null check (store in ('app_store', 'play_store', 'test')),
  product_id text not null check (length(product_id) between 1 and 200),
  period text not null check (period in ('trial', 'normal')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger entitlements_set_updated_at before update on private.entitlements
  for each row execute function ops.set_updated_at();
alter table private.entitlements enable row level security;
create policy "Own rows: read" on private.entitlements for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on private.entitlements to authenticated;
grant all on private.entitlements to service_role;

-- Invitations: free access for a person, by the email they sign in with. Only admins see or
-- change them; the person never sees this table, only the result through ops.my_access().
create table ops.access_grants (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
                                    and length(email) <= 254),
  -- A first name or a word to recognise the invitation by; never sensitive data.
  note text check (note is null or length(note) <= 120),
  ends_on date,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger access_grants_set_updated_at before update on ops.access_grants
  for each row execute function ops.set_updated_at();
alter table ops.access_grants enable row level security;
create policy "Admins: read" on ops.access_grants for select to authenticated
  using ((select ops.is_admin()));
create policy "Admins: insert" on ops.access_grants for insert to authenticated
  with check ((select ops.is_admin()));
create policy "Admins: update" on ops.access_grants for update to authenticated
  using ((select ops.is_admin())) with check ((select ops.is_admin()));
create policy "Admins: delete" on ops.access_grants for delete to authenticated
  using ((select ops.is_admin()));
grant select, insert, update, delete on ops.access_grants to authenticated;
grant all on ops.access_grants to service_role;

-- Songs the owner marks as a free sample play for everyone.
alter table content.songs add column free_sample boolean not null default false;

-- The caller's access. An invitation counts only for a confirmed email, so nobody gets it by
-- signing up with someone else's address. Never says anything about other people.
create function ops.my_access()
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
  admin as (select 1 from ops.admins a, me where a.user_id = me.id)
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
  end;
$$;
revoke all on function ops.my_access() from public;
grant execute on function ops.my_access() to anon, authenticated, service_role;

-- GDPR art. 15/20: same export as before, plus the subscription row.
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
    'access', ops.my_access()
  );
$$;
revoke execute on function private.export_my_data() from public, anon;
grant execute on function private.export_my_data() to authenticated;
