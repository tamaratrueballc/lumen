-- Review desk (D-39): only admins see and record decisions; anyone can read which files are approved.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(9);

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'paul@example.test', now()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'reader@example.test', now());
insert into ops.admins (user_id) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
insert into ops.content_reviews (item_path, content_hash, decision, comment) values
  ('explanations/john-3-16.md', repeat('a', 64), 'changes_requested', 'Shorten the second part.');

select is((select relrowsecurity from pg_class where oid = 'ops.content_reviews'::regclass), true,
  'Row-level security is on for reviews');

set local role anon;
select throws_ok($$select * from ops.content_reviews$$, '42501', null,
  'Anonymous visitors cannot read reviews');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is((select count(*) from ops.content_reviews)::int, 0, 'A reader sees no reviews');
select throws_ok($$insert into ops.content_reviews (item_path, content_hash, decision)
  values ('journeys/psalms/psalm-001.md', repeat('b', 64), 'approved')$$, '42501', null,
  'A reader cannot approve');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select count(*) from ops.content_reviews)::int, 1, 'An admin sees the reviews');
select lives_ok($$insert into ops.content_reviews (item_path, content_hash, decision)
  values ('journeys/psalms/psalm-001.md', repeat('b', 64), 'approved')$$, 'An admin approves a file');
select throws_ok($$insert into ops.content_reviews (item_path, content_hash, decision)
  values ('../secrets.md', repeat('b', 64), 'approved')$$, '23514', null, 'Only content paths');
select throws_ok($$insert into ops.content_reviews (item_path, content_hash, decision)
  values ('verses/verse-of-the-day.md', repeat('c', 64), 'changes_requested')$$, '23514', null,
  'Asking for changes needs a comment');

set local role anon;
select results_eq($$select item_path, content_hash from ops.approved_reviews()$$,
  $$values ('journeys/psalms/psalm-001.md'::text, repeat('b', 64))$$,
  'Anyone can read which files are approved, without comments');

select * from finish();
rollback;
