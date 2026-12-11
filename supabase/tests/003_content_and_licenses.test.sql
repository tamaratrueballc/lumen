-- Published content is public; unpublished content is invisible; publishing needs a verified licence.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(23);

-- Fixture: one verse of BSB, inserted by the (superuser) import tool.
insert into content.bible_books (translation_id, book_code, name, canonical_order, chapter_count)
  select id, 'RUT', 'Ruth', 8, 4 from content.bible_translations where code = 'BSB';
insert into content.bible_chapters (book_id, chapter, verse_count)
  select b.id, 1, 22 from content.bible_books b join content.bible_translations t on t.id = b.translation_id where t.code = 'BSB';
insert into content.bible_verses (chapter_id, translation_id, book_code, chapter, verse, text)
  select c.id, t.id, 'RUT', 1, 2, 'The man was named Elimelech, his wife was named Naomí.'
  from content.bible_chapters c join content.bible_books b on b.id = c.book_id
  join content.bible_translations t on t.id = b.translation_id where t.code = 'BSB';

select is((select array_agg(code order by sort_order) from content.bible_translations), array['BSB', 'WEB', 'KJV'],
  'The three approved translations are registered');
select is((select excluded_countries from content.bible_translations where code = 'KJV'), array['GB'],
  'KJV is excluded in GB (stored in the database)');
select is((select array_agg(code order by sort_order) from content.bible_translations where canon = 'ecumenical'), array['WEB', 'KJV'],
  'WEB and KJV (with Apocrypha) carry the broader canon');
select is((select count(*)::int from content.content_licenses where status = 'pending'), 3,
  'Licences start pending until a person verifies them');

-- Unpublished: invisible to app users.
set local role anon;
select is((select count(*)::int from content.bible_translations), 0, 'anon sees no unpublished translations');
select is((select count(*)::int from content.bible_verses), 0, 'anon sees no verses of unpublished translations');
select is((select count(*)::int from content.content_licenses), 0, 'anon sees no unverified licences');
select is((select count(*)::int from content.canonical_books), 84, 'anon can read the canonical book catalogue');
reset role;

-- Publishing without a verified licence is blocked.
select throws_ok($$update content.bible_translations set is_active = true where code = 'BSB'$$,
  '23514', null, 'Cannot publish a translation whose licence is pending');
select throws_ok($$update content.content_licenses set status = 'verified' where source_key = 'bible.bsb'$$,
  '23514', null, 'A licence cannot be marked verified without a reviewer and date');

update content.content_licenses set status = 'verified', verified_by = 'pgTAP fixture', verified_at = now()
  where source_key = 'bible.bsb';
select lives_ok($$update content.bible_translations set is_active = true where code = 'BSB'$$,
  'A translation with a verified licence can be published');
select throws_ok($$update content.content_licenses set status = 'pending' where source_key = 'bible.bsb'$$,
  '23514', null, 'A licence cannot be downgraded while its content is published');

-- Published: visible.
set local role anon;
select is((select array_agg(code) from content.bible_translations), array['BSB'], 'anon now sees BSB only');
select is((select count(*)::int from content.bible_verses), 1, 'anon can read BSB verses');
select is((select count(*)::int from content.bible_chapters), 1, 'anon can read BSB chapters');
select is((select count(*)::int from content.content_licenses), 1, 'anon can read the verified licence');
select is(
  (select count(*)::int from content.bible_verses
    where search_vector @@ websearch_to_tsquery('content.english_unaccent', 'naomi')),
  1, 'Full-text search ignores accents');
select throws_ok($$insert into content.bible_verses (chapter_id, translation_id, book_code, chapter, verse, text)
  select chapter_id, translation_id, book_code, chapter, 3, 'x' from content.bible_verses$$,
  '42501', null, 'anon cannot write verses');
select throws_ok($$update content.bible_translations set excluded_countries = '{}'$$,
  '42501', null, 'anon cannot change country exclusions');
reset role;

set local role authenticated;
select throws_ok($$update content.bible_verses set text = 'changed'$$, '42501', null, 'Users cannot change Bible text');
reset role;

-- Data rules.
select throws_ok($$update content.bible_translations set excluded_countries = '{GBR}' where code = 'KJV'$$,
  '23514', null, 'Excluded countries must be ISO alpha-2');
select throws_ok($$update content.bible_translations set excluded_countries = '{gb}' where code = 'KJV'$$,
  '23514', null, 'Excluded countries must be upper case');
select throws_ok($$insert into content.bible_verses (chapter_id, translation_id, book_code, chapter, verse, text)
  select chapter_id, translation_id, book_code, chapter, verse, 'duplicate' from content.bible_verses$$,
  '23505', null, 'A verse cannot be imported twice');

select * from finish();
rollback;
