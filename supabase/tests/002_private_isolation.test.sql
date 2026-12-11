-- Each user sees and changes only their own private rows; anon sees nothing.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(33);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@example.test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@example.test');
insert into auth.users (id, email, raw_user_meta_data) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'c@example.test',
   '{"consents": {"terms": "2026-12-11", "privacy_policy": "2026-12-11", "religious_data": "2026-12-11", "evil": "x", "marketing_email": 42}}');

select is(
  (select array_agg(consent_type || '@' || document_version order by consent_type) from private.user_consents
    where user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  array['privacy_policy@2026-12-11', 'religious_data@2026-12-11', 'terms@2026-12-11'],
  'Consents given at sign-up are logged; unknown or malformed entries are ignored');
select is((select count(*)::int from private.user_consents where user_id <> 'cccccccc-cccc-cccc-cccc-cccccccccccc'), 0,
  'No consent is recorded without the user giving it');

select is((select count(*)::int from private.profiles), 3, 'Signing up creates a profile');
select is((select count(*)::int from private.user_settings where translation_code = 'BSB' and reading_font_size = 20),
  3, 'Signing up creates default settings (BSB, 20 pt)');

-- User A writes their data.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
insert into private.bible_bookmarks (user_id, book_code, chapter, verse) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'JHN', 3, 16);
insert into private.bible_highlights (user_id, book_code, chapter, verse) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'PSA', 23, 1);
insert into private.bible_notes (user_id, book_code, chapter, start_verse, end_verse, body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ROM', 8, 28, 28, 'A private note');
insert into private.reading_progress (user_id, book_code, chapter) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'GEN', 1);
insert into private.user_consents (user_id, consent_type, document_version, granted) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'terms', 'draft-0', true);

-- User B writes theirs.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
insert into private.bible_bookmarks (user_id, book_code, chapter, verse) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'JHN', 3, 16);
insert into private.bible_notes (user_id, book_code, chapter, start_verse, end_verse, body) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'PSA', 23, 1, 6, 'B''s note');

-- B sees only B.
select is((select count(*)::int from private.profiles), 1, 'B sees one profile');
select is((select id from private.profiles), 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid, '… and it is their own');
select is((select count(*)::int from private.user_settings), 1, 'B sees only their settings');
select is((select count(*)::int from private.bible_bookmarks), 1, 'B sees only their bookmark');
select is((select count(*)::int from private.bible_highlights), 0, 'B cannot see A''s highlight');
select is((select count(*)::int from private.bible_notes), 1, 'B sees only their note');
select is((select body from private.bible_notes), 'B''s note', '… with their own text');
select is((select count(*)::int from private.reading_progress), 0, 'B cannot see A''s reading progress');
select is((select count(*)::int from private.user_consents), 0, 'B cannot see A''s consents');

-- B cannot change or delete A's rows (RLS filters them out: 0 rows affected).
with u as (update private.bible_notes set body = 'hacked' where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning 1)
select is((select count(*)::int from u), 0, 'B cannot update A''s notes');
with d as (delete from private.bible_highlights where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning 1)
select is((select count(*)::int from d), 0, 'B cannot delete A''s highlights');
with u as (update private.user_settings set reading_font_size = 32 where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning 1)
select is((select count(*)::int from u), 0, 'B cannot change A''s settings');
with u as (update private.profiles set display_name = 'x' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning 1)
select is((select count(*)::int from u), 0, 'B cannot change A''s profile');

-- B cannot write rows on A's behalf.
select throws_ok(
  $$insert into private.bible_notes (user_id, book_code, chapter, start_verse, end_verse, body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'GEN', 1, 1, 1, 'forged')$$,
  '42501', null, 'B cannot insert a note for A');
select throws_ok(
  $$insert into private.bible_bookmarks (user_id, book_code, chapter, verse) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'GEN', 1, 1)$$,
  '42501', null, 'B cannot insert a bookmark for A');
select throws_ok(
  $$insert into private.user_consents (user_id, consent_type, document_version, granted) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'terms', 'draft-0', false)$$,
  '42501', null, 'B cannot record consent for A');
select throws_ok(
  $$update private.bible_notes set user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  '42501', null, 'B cannot move their note to A');

-- B can manage their own rows.
with u as (update private.user_settings set reading_font_size = 24, translation_code = 'KJV' returning 1)
select is((select count(*)::int from u), 1, 'B can update their own settings');
with d as (delete from private.bible_bookmarks returning 1)
select is((select count(*)::int from d), 1, 'B can delete their own bookmark');

-- Consent log is append-only for clients.
select throws_ok($$update private.user_consents set granted = false$$, '42501', null, 'Consents cannot be edited by clients');
select throws_ok($$delete from private.user_consents$$, '42501', null, 'Consents cannot be deleted by clients');
select throws_ok($$delete from private.profiles$$, '42501', null, 'Profiles cannot be deleted directly (use delete_my_account)');

-- A still has all their data.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select body from private.bible_notes), 'A private note', 'A''s note is untouched');
select is((select count(*)::int from private.bible_highlights), 1, 'A''s highlight is untouched');
select is((select reading_font_size::int from private.user_settings), 20, 'A''s settings are untouched');

-- Authenticated request without a user id sees nothing.
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select is((select count(*)::int from private.bible_notes), 0, 'A token without a subject sees no private rows');

-- anon has no access at all.
reset role;
set local role anon;
select throws_ok($$select * from private.bible_notes$$, '42501', null, 'anon cannot read notes');
select throws_ok($$select * from private.profiles$$, '42501', null, 'anon cannot read profiles');
select throws_ok($$insert into private.bible_bookmarks (user_id, book_code, chapter) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'GEN', 1)$$,
  '42501', null, 'anon cannot write bookmarks');

select * from finish();
rollback;
