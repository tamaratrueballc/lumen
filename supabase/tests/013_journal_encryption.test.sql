-- Encrypted journal (D-35): wrapped keys are private to their owner; an entry is either plain
-- or sealed, never both.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(10);

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'one@example.test', now()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'two@example.test', now());
insert into private.journal_keys (user_id, kdf_n, pass_salt, pass_wrapped, recovery_salt, recovery_wrapped)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 32768, repeat('s', 24), 'v1.' || repeat('w', 90),
        repeat('r', 24), 'v1.' || repeat('x', 90));

select is((select relrowsecurity from pg_class where oid = 'private.journal_keys'::regclass), true,
  'Row-level security is on for journal keys');

set local role anon;
select throws_ok($$select * from private.journal_keys$$, '42501', null, 'Anonymous visitors cannot read keys');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select count(*) from private.journal_keys)::int, 0, 'Someone else''s wrapped key is not visible');
select lives_ok($$insert into private.journal_keys (user_id, kdf_n, pass_salt, pass_wrapped, recovery_salt, recovery_wrapped)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 32768, repeat('s', 24), 'v1.' || repeat('w', 90), repeat('r', 24), 'v1.' || repeat('x', 90))$$,
  'A person stores their own wrapped key');
update private.journal_keys set kdf_n = 1024 where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select is((select count(*) from private.journal_keys)::int, 1, 'Only one''s own key is visible');
select lives_ok($$insert into private.journal_entries (user_id, client_id, sealed)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'sealed-0001', 'v1.' || repeat('c', 80))$$,
  'A sealed entry has no plain title or body');
select throws_ok($$insert into private.journal_entries (user_id, client_id, body, sealed)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'sealed-0002', 'plain text', 'v1.' || repeat('c', 80))$$,
  '23514', null, 'An entry is never both plain and sealed');
select throws_ok($$insert into private.journal_entries (user_id, client_id)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'empty-0003')$$,
  '23514', null, 'An entry is never empty');
select ok(private.export_my_data() ? 'journal_key', 'The export includes the wrapped key');
reset role;
select is((select kdf_n from private.journal_keys where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 32768,
  'Nobody changes someone else''s key');

select * from finish();
rollback;
