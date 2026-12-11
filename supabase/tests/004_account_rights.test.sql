-- GDPR: users can export and delete their own data, and nobody else's.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(11);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@example.test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@example.test');
insert into private.bible_notes (user_id, book_code, chapter, start_verse, end_verse, body) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'JHN', 1, 1, 5, 'A1'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'JHN', 1, 6, 8, 'A2'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'JHN', 1, 1, 1, 'B1');
insert into private.bible_highlights (user_id, book_code, chapter, verse) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'PSA', 23, 1);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((private.export_my_data() ->> 'user_id')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, 'Export is for the caller');
select is(jsonb_array_length(private.export_my_data() -> 'notes'), 2, 'Export contains the caller''s notes');
select is(jsonb_array_length(private.export_my_data() -> 'highlights'), 0, 'Export never contains other users'' data');
select ok(private.export_my_data() ? 'settings' and private.export_my_data() ? 'consents', 'Export includes settings and consents');

select lives_ok($$select private.delete_my_account()$$, 'A can delete their own account');
reset role;
select is((select count(*)::int from auth.users where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0, 'A''s auth user is gone');
select is((select count(*)::int from private.bible_notes where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0, 'A''s notes are gone');
select is((select count(*)::int from private.profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0, 'A''s profile is gone');
select is((select count(*)::int from private.bible_notes), 1, 'B''s data is untouched');

set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$select private.delete_my_account()$$, '42501', null, 'Deletion requires an authenticated user');
reset role;
set local role anon;
select throws_ok($$select private.export_my_data()$$, '42501', null, 'anon cannot call export');

select * from finish();
rollback;
