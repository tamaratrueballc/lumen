-- Daily free unlock (D-32): one song or study text a day for a free account, chosen by the
-- person; the song function lets that song play; nobody changes or sees others' unlocks.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(15);

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'free@example.test', now()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'other@example.test', now());
insert into content.songs (id, title, artist, rights_holder, licence_source, audio_key,
                           duration_seconds, licence, licence_verified_by, licence_verified_at,
                           status, published_at) values
  ('11111111-1111-1111-1111-111111111111', 'Psalm 23', 'Echoes of the Psalms', 'Echoes of the Psalms',
   'Made with SUNO Premier', 'songs/11111111-1111-1111-1111-111111111111/psalm-23.mp3', 300,
   'verified', 'Paul', '2026-12-19', 'published', now()),
  ('22222222-2222-2222-2222-222222222222', 'Psalm 46', 'Echoes of the Psalms', 'Echoes of the Psalms',
   'Made with SUNO Premier', 'songs/22222222-2222-2222-2222-222222222222/psalm-46.mp3', 300,
   'verified', 'Paul', '2026-12-19', 'published', now());

select is((select relrowsecurity from pg_class where oid = 'private.daily_unlocks'::regclass), true,
  'Row-level security is on for daily unlocks');

set local role anon;
select throws_ok($$select private.unlock_today(current_date, 'song', '11111111-1111-1111-1111-111111111111')$$,
  '42501', null, 'Without an account there is no daily unlock');
select ok(not ops.can_play_song('11111111-1111-1111-1111-111111111111'), 'Anonymous visitors cannot play a locked song');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select ok(not ops.can_play_song('11111111-1111-1111-1111-111111111111'), 'A free account cannot play a locked song …');
select is(private.unlock_today(current_date, 'song', '11111111-1111-1111-1111-111111111111') ->> 'id',
  '11111111-1111-1111-1111-111111111111', '… until it uses today''s unlock on it');
select ok(ops.can_play_song('11111111-1111-1111-1111-111111111111'), 'The unlocked song plays');
select ok(not ops.can_play_song('22222222-2222-2222-2222-222222222222'), 'Another song stays locked');
select is(private.unlock_today(current_date, 'study', 'john-3-16-21') ->> 'id',
  '11111111-1111-1111-1111-111111111111', 'A second unlock the same day keeps the first choice');
select is(jsonb_array_length(ops.my_access() -> 'unlocks'), 1, 'my_access lists the day''s unlock');
select throws_ok($$select private.unlock_today(current_date + 5, 'study', 'john-3-16-21')$$,
  '22023', null, 'The day must be today (within a day, for time zones)');
select throws_ok($$select private.unlock_today(current_date + 1, 'song', '99999999-9999-9999-9999-999999999999')$$,
  'P0002', null, 'Only published songs can be unlocked');
select throws_ok($$delete from private.daily_unlocks$$, '42501', null, 'Nobody can undo an unlock to choose again');

reset role;
insert into private.daily_unlocks (user_id, unlock_date, item_kind, item_id)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_date - 10, 'study', 'old-choice');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select private.unlock_today(current_date + 1, 'study', 'john-3-16-21');
select is((select count(*)::int from private.daily_unlocks where unlock_date < current_date - 2), 0,
  'Choices older than two days are not kept');

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is((select count(*)::int from private.daily_unlocks), 0, 'Nobody sees other people''s unlocks');
select ok(not ops.can_play_song('11111111-1111-1111-1111-111111111111'), 'Someone else''s unlock does not open the song for others');

select * from finish();
rollback;
