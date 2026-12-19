-- Synced lyrics: everyone reads the cues of published songs; only admins write them.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(7);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'admin@example.test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'reader@example.test');
insert into ops.admins (user_id) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
insert into content.songs (id, title, artist, rights_holder, licence_source) values
  ('11111111-1111-1111-1111-111111111111', 'Psalm 23', 'Echoes of the Psalms', 'Echoes of the Psalms',
   'Made with SUNO Premier');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
insert into content.song_cues (song_id, line_index, line_text, starts_at_ms, book_code, chapter, verse)
  values ('11111111-1111-1111-1111-111111111111', 0, 'The Lord is my shepherd', 12500, 'PSA', 23, 1);
select is((select count(*)::int from content.song_cues), 1, 'An admin marks a line');
select throws_ok($$insert into content.song_cues (song_id, line_index, line_text, starts_at_ms, book_code) values ('11111111-1111-1111-1111-111111111111', 1, 'I shall not want', 15000, 'PSA')$$,
  '23514', null, 'A verse needs book, chapter and verse together');
select throws_ok($$insert into content.song_cues (song_id, line_index, line_text, starts_at_ms) values ('11111111-1111-1111-1111-111111111111', 0, 'Again', 1)$$,
  '23505', null, 'One cue per line');
select lives_ok($$insert into content.song_cues (song_id, line_index, line_text, starts_at_ms) values ('11111111-1111-1111-1111-111111111111', 1, 'Instrumental', 20000)$$,
  'A line may have no verse');

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is((select count(*)::int from content.song_cues), 0, 'Cues of a draft song are hidden from readers');
select throws_ok($$insert into content.song_cues (song_id, line_index, line_text, starts_at_ms) values ('11111111-1111-1111-1111-111111111111', 5, 'Mine', 1)$$,
  '42501', null, 'Readers cannot write cues');

reset role;
update content.songs set audio_key = 'songs/11111111-1111-1111-1111-111111111111/psalm-23.mp3',
  duration_seconds = 300, licence = 'verified', licence_verified_by = 'Paul',
  licence_verified_at = '2026-12-19', status = 'published', published_at = now();
set local role anon;
select is((select count(*)::int from content.song_cues), 2, 'Cues of a published song are public');

select * from finish();
rollback;
