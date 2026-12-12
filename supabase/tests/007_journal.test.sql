-- The journal is private: each user reads and changes only their own entries; anon nothing.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(12);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@example.test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@example.test');

select has_table('private', 'journal_entries', 'The journal table exists');
select is((select relrowsecurity from pg_class where oid = 'private.journal_entries'::regclass), true,
  'Row-level security is on');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
insert into private.journal_entries (user_id, client_id, title, body)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a-entry-0001', 'Morning', 'A private prayer');
select throws_ok(
  $$insert into private.journal_entries (user_id, client_id, body) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'forged-0001', 'x')$$,
  '42501', null, 'A cannot write into B''s journal');
select throws_ok(
  $$insert into private.journal_entries (user_id, client_id, body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a-entry-0001', 'again')$$,
  '23505', null, 'The same device entry cannot be stored twice');
select (private.export_my_data() -> 'journal' -> 0 ->> 'body') = 'A private prayer' as exported \gset
select ok(:'exported'::boolean, 'The export includes the journal');

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
insert into private.journal_entries (user_id, client_id, body)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b-entry-0001', 'B writes');
select is((select count(*)::int from private.journal_entries), 1, 'B sees only their own entry');
select is((select body from private.journal_entries), 'B writes', '… with their own text');
update private.journal_entries set body = 'changed' where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
delete from private.journal_entries where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

set local role anon;
select throws_ok($$select count(*) from private.journal_entries$$, '42501', null,
  'Anonymous visitors cannot read the journal at all');

reset role;
select is((select body from private.journal_entries where client_id = 'a-entry-0001'), 'A private prayer',
  'B could neither change nor delete A''s entry');
select throws_ok(
  $$insert into private.journal_entries (user_id, client_id, body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a-entry-0002', '')$$,
  '23514', null, 'An empty entry is refused');
select throws_ok(
  $$insert into private.journal_entries (user_id, client_id, title, body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a-entry-0003', '', 'x')$$,
  '23514', null, 'An empty title is refused (use no title instead)');

delete from auth.users where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is((select count(*)::int from private.journal_entries where client_id = 'a-entry-0001'), 0,
  'Deleting the account deletes the journal');

select * from finish();
rollback;
