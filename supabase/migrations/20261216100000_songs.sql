-- Phase 4 (D-28): worship songs uploaded by the owner from the admin panel, each linked to
-- the Bible passages it sings. The audio lives in Cloudflare R2; this table keeps only the
-- object key. Everyone may read published songs; only admins write. Additive migration.

-- Admins: people allowed to use the admin panel. Added by hand with the service role
-- (SQL editor); nobody can make themselves an admin.
create table ops.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger admins_set_updated_at before update on ops.admins
  for each row execute function ops.set_updated_at();
alter table ops.admins enable row level security;
create policy "Admins: see own row" on ops.admins for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on ops.admins to authenticated;
grant all on ops.admins to service_role;

create function ops.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from ops.admins where user_id = (select auth.uid()));
$$;
revoke all on function ops.is_admin() from public;
grant execute on function ops.is_admin() to anon, authenticated, service_role;

create table content.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 2 and 120),
  artist text not null check (length(artist) between 2 and 80),
  -- Plain lines; a blank line between sections; an optional [Label] line on top of one.
  lyrics text not null default '' check (length(lyrics) <= 20000),
  -- Object key in the R2 bucket (songs/<id>/<file>), set once the upload has finished.
  audio_key text unique check (audio_key is null or audio_key ~ '^songs/[0-9a-f-]{36}/[a-z0-9-]+\.(mp3|m4a|aac)$'),
  audio_bytes integer check (audio_bytes is null or audio_bytes between 1 and 104857600),
  duration_seconds integer check (duration_seconds is null or duration_seconds between 1 and 3600),
  rights_holder text not null check (length(rights_holder) >= 2),
  -- Where the right to play it in the app comes from (e.g. "Made with SUNO Premier").
  licence_source text not null check (length(licence_source) >= 10),
  licence text not null default 'unverified' check (licence in ('unverified', 'verified')),
  licence_verified_by text,
  licence_verified_at date,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint songs_verified_needs_who_and_when check (
    licence = 'unverified' or (licence_verified_by is not null and licence_verified_at is not null)
  ),
  -- Nothing is published without its audio and a licence a person has verified.
  constraint songs_published_is_complete check (
    status = 'draft' or (audio_key is not null and duration_seconds is not null
      and licence = 'verified' and published_at is not null)
  )
);
create trigger songs_set_updated_at before update on content.songs
  for each row execute function ops.set_updated_at();

-- The passages a song sings: a whole chapter (verses null) or a verse range, in any book.
create table content.song_passages (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references content.songs (id) on delete cascade,
  book_code text not null references content.canonical_books (book_code),
  start_chapter smallint not null check (start_chapter > 0),
  start_verse smallint check (start_verse is null or start_verse > 0),
  end_chapter smallint not null,
  end_verse smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_chapter >= start_chapter),
  check ((start_verse is null) = (end_verse is null)),
  check (start_verse is null or end_chapter > start_chapter or end_verse >= start_verse),
  unique nulls not distinct (song_id, book_code, start_chapter, start_verse, end_chapter, end_verse)
);
create trigger song_passages_set_updated_at before update on content.song_passages
  for each row execute function ops.set_updated_at();
create index song_passages_lookup_idx on content.song_passages (book_code, start_chapter, end_chapter);
create index song_passages_song_idx on content.song_passages (song_id);

alter table content.songs enable row level security;
alter table content.song_passages enable row level security;

create policy "Published songs are public; admins see all" on content.songs for select
  to anon, authenticated using (status = 'published' or (select ops.is_admin()));
create policy "Admins: insert songs" on content.songs for insert to authenticated
  with check ((select ops.is_admin()));
create policy "Admins: update songs" on content.songs for update to authenticated
  using ((select ops.is_admin())) with check ((select ops.is_admin()));
create policy "Admins: delete songs" on content.songs for delete to authenticated
  using ((select ops.is_admin()));

create policy "Passages of visible songs" on content.song_passages for select
  to anon, authenticated using (
    exists (select 1 from content.songs s where s.id = song_id
      and (s.status = 'published' or (select ops.is_admin())))
  );
create policy "Admins: insert passages" on content.song_passages for insert to authenticated
  with check ((select ops.is_admin()));
create policy "Admins: update passages" on content.song_passages for update to authenticated
  using ((select ops.is_admin())) with check ((select ops.is_admin()));
create policy "Admins: delete passages" on content.song_passages for delete to authenticated
  using ((select ops.is_admin()));

grant select on content.songs, content.song_passages to anon, authenticated;
grant insert, update, delete on content.songs, content.song_passages to authenticated;
grant all on content.songs, content.song_passages to service_role;
