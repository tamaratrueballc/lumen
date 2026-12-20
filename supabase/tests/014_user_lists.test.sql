-- My lists (D-37): each person reads and changes only their own lists.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(10);

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'one@example.test', now()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'two@example.test', now());
insert into private.user_lists (id, user_id, name, items) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Theirs',
   '[{"kind":"song","id":"psalm-23"}]');

select is((select relrowsecurity from pg_class where oid = 'private.user_lists'::regclass), true,
  'Row-level security is on for lists');

set local role anon;
select throws_ok($$select * from private.user_lists$$, '42501', null,
  'Anonymous visitors cannot read lists');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select count(*) from private.user_lists)::int, 0, 'Someone else''s lists are not visible');
select lives_ok($$insert into private.user_lists (user_id, name, items) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Morning',
   '[{"kind":"song","id":"psalm-23"},{"kind":"verse","book":"PSA","chapter":23,"verse":1}]')$$,
  'A person saves a list of songs and verses');
select throws_ok($$insert into private.user_lists (user_id, name) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Not mine')$$, '42501', null,
  'Nobody saves lists for someone else');
select throws_ok($$insert into private.user_lists (user_id, name, items) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Bad', '{"kind":"song"}')$$, '23514', null,
  'Items are a list');
select throws_ok($$insert into private.user_lists (user_id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '')$$, '23514', null, 'A list has a name');
select is(jsonb_array_length(private.export_my_data() -> 'lists'), 1, 'The export includes the lists');
update private.user_lists set name = 'Changed' where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
delete from private.user_lists where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
reset role;
select is((select name from private.user_lists where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  'Theirs', 'Nobody changes or deletes someone else''s list');

insert into private.user_lists (user_id, name)
  select 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'List ' || n from generate_series(2, 50) n;
select throws_ok($$insert into private.user_lists (user_id, name) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'One too many')$$, '23514', null, 'At most 50 lists');

select * from finish();
rollback;
