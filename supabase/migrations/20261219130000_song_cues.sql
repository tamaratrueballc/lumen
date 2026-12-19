-- Synced lyrics (D-33): for each line of a song's lyrics, the moment it starts and, optionally,
-- the Bible verse it sings. The owner marks them in the admin panel while listening; the app
-- highlights the line being sung and offers to open that verse. Additive migration.

create table content.song_cues (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references content.songs (id) on delete cascade,
  -- Position of the line among all lyric lines, counting from 0 across sections.
  line_index smallint not null check (line_index between 0 and 999),
  -- The line as it was when marked: if the lyrics change, the app ignores cues that no longer match.
  line_text text not null check (length(line_text) between 1 and 300),
  starts_at_ms integer not null check (starts_at_ms between 0 and 3600000),
  book_code text references content.canonical_books (book_code),
  chapter smallint check (chapter is null or chapter > 0),
  verse smallint check (verse is null or verse > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (song_id, line_index),
  constraint song_cues_verse_is_whole check (
    (book_code is null and chapter is null and verse is null)
    or (book_code is not null and chapter is not null and verse is not null)
  )
);
create trigger song_cues_set_updated_at before update on content.song_cues
  for each row execute function ops.set_updated_at();

alter table content.song_cues enable row level security;
create policy "Cues of visible songs" on content.song_cues for select
  to anon, authenticated using (
    exists (select 1 from content.songs s where s.id = song_id
      and (s.status = 'published' or (select ops.is_admin())))
  );
create policy "Admins: insert cues" on content.song_cues for insert to authenticated
  with check ((select ops.is_admin()));
create policy "Admins: update cues" on content.song_cues for update to authenticated
  using ((select ops.is_admin())) with check ((select ops.is_admin()));
create policy "Admins: delete cues" on content.song_cues for delete to authenticated
  using ((select ops.is_admin()));

grant select on content.song_cues to anon, authenticated;
grant insert, update, delete on content.song_cues to authenticated;
grant all on content.song_cues to service_role;
