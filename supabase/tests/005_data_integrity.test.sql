-- Constraints that protect user data and keep references translation-independent.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(10);

insert into auth.users (id, email) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@example.test');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

insert into private.bible_highlights (user_id, book_code, chapter, verse) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'JHN', 3, 16);
select throws_ok($$insert into private.bible_highlights (user_id, book_code, chapter, verse) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'JHN', 3, 16)$$,
  '23505', null, 'One highlight per verse');
insert into private.bible_bookmarks (user_id, book_code, chapter) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'PSA', 23);
select throws_ok($$insert into private.bible_bookmarks (user_id, book_code, chapter) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'PSA', 23)$$,
  '23505', null, 'One bookmark per chapter');
select lives_ok($$insert into private.bible_bookmarks (user_id, book_code, chapter, verse) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'PSA', 23, 1)$$,
  'A verse bookmark can coexist with a chapter bookmark');
select throws_ok($$insert into private.bible_bookmarks (user_id, book_code, chapter, verse) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'XYZ', 1, 1)$$,
  '23503', null, 'Unknown book codes are rejected');
select lives_ok($$insert into private.bible_bookmarks (user_id, book_code, chapter, verse) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'TOB', 1, 1)$$,
  'Deuterocanonical references are valid regardless of the active translation');
select throws_ok($$insert into private.bible_notes (user_id, book_code, chapter, start_verse, end_verse, body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'JHN', 3, 18, 16, 'x')$$,
  '23514', null, 'Note ranges must not be reversed');
select throws_ok($$update private.user_settings set reading_font_size = 40$$, '23514', null, 'Reading size is limited to 16–32');
select throws_ok($$update private.user_settings set translation_code = 'NIV'$$, '23503', null, 'Only registered translations can be chosen');
select throws_ok($$update private.user_settings set locale = 'fr'$$, '23514', null, 'Only supported locales');
select is((select count(*)::int from information_schema.columns where table_schema = 'private'
  and column_name = 'translation_id'), 0, 'No private table references a translation id');

select * from finish();
rollback;
