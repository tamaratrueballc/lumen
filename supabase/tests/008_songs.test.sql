-- Songs: anyone reads published songs and their passages; only admins write or see drafts;
-- a song is published only with its audio and a verified licence.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(16);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'admin@example.test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'reader@example.test');
insert into ops.admins (user_id, note) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'test admin');

select is((select relrowsecurity from pg_class where oid = 'content.songs'::regclass), true,
  'Row-level security is on for songs');
select is((select relrowsecurity from pg_class where oid = 'content.song_passages'::regclass), true,
  '… and for their passages');

-- The admin writes a draft and its passage.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select ok(ops.is_admin(), 'The admin is recognised');
insert into content.songs (id, title, artist, rights_holder, licence_source)
  values ('11111111-1111-1111-1111-111111111111', 'The Lord Is My Shepherd', 'Echoes of the Psalms',
          'Echoes of the Psalms', 'Made with SUNO Premier');
insert into content.song_passages (song_id, book_code, start_chapter, end_chapter)
  values ('11111111-1111-1111-1111-111111111111', 'PSA', 23, 23);
select throws_ok(
  $$update content.songs set status = 'published', published_at = now() where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'A song without audio or a verified licence cannot be published');
select throws_ok(
  $$update content.songs set licence = 'verified' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'A verified licence needs who verified it and when');
select throws_ok(
  $$update content.songs set audio_key = '../secret.mp3' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'The audio key must be a song object key');
select throws_ok(
  $$insert into content.song_passages (song_id, book_code, start_chapter, end_chapter) values ('11111111-1111-1111-1111-111111111111', 'XYZ', 1, 1)$$,
  '23503', null, 'A passage must name a real book');
select throws_ok(
  $$insert into content.song_passages (song_id, book_code, start_chapter, start_verse, end_chapter, end_verse) values ('11111111-1111-1111-1111-111111111111', 'PSA', 46, 10, 46, 2)$$,
  '23514', null, 'A verse range cannot run backwards');

-- A reader and an anonymous visitor see no drafts and cannot write.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select ok(not ops.is_admin(), 'A reader is not an admin');
select is((select count(*)::int from content.songs), 0, 'A reader does not see drafts');
select throws_ok(
  $$insert into content.songs (title, artist, rights_holder, licence_source) values ('Mine', 'Me', 'Me', 'I made this one up')$$,
  '42501', null, 'A reader cannot add songs');
select throws_ok($$insert into ops.admins (user_id) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  '42501', null, 'Nobody can make themselves an admin');

-- The admin publishes it properly.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
update content.songs set audio_key = 'songs/11111111-1111-1111-1111-111111111111/the-lord-is-my-shepherd.mp3',
  duration_seconds = 342, licence = 'verified', licence_verified_by = 'Paul',
  licence_verified_at = '2026-12-16', status = 'published', published_at = now()
  where id = '11111111-1111-1111-1111-111111111111';
select is((select status from content.songs), 'published', 'With audio and a verified licence it is published');

set local role anon;
select is((select count(*)::int from content.songs), 1, 'Anyone can see a published song');
select is((select book_code || ' ' || start_chapter from content.song_passages), 'PSA 23',
  '… and the passage it sings');
select throws_ok($$delete from content.songs$$, '42501', null, 'Anonymous visitors cannot delete songs');

reset role;
select * from finish();
rollback;
