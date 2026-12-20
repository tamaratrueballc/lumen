-- Daily texts (D-41): anyone reads published days; only admins write or upload a month.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(12);

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'paul@example.test', now()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'reader@example.test', now());
insert into ops.admins (user_id) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
insert into content.daily_texts (day, verse_book, verse_chapter, verse_start, verse_end, status, published_at)
  values ('2027-01-01', 'PSA', 23, 1, 1, 'published', now());
insert into content.daily_texts (day, devotional_title, devotional_passage, devotional_body)
  values ('2027-01-02', 'Be still', 'Psalm 46:10', 'Psalm 46 is not a quiet psalm at all.');

select is((select relrowsecurity from pg_class where oid = 'content.daily_texts'::regclass), true,
  'Row-level security is on for daily texts');

set local role anon;
select is((select count(*) from content.daily_texts)::int, 1, 'Anyone reads published days only');
select throws_ok($$insert into content.daily_texts (day, verse_book, verse_chapter, verse_start, verse_end)
  values ('2027-01-03', 'PSA', 1, 1, 1)$$, '42501', null, 'Anonymous visitors cannot write');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is((select count(*) from content.daily_texts)::int, 1, 'A reader does not see drafts');
select throws_ok($$select content.replace_daily_month('2027-02-01', '[]'::jsonb)$$, '42501', null,
  'A reader cannot upload a month');
select is((select count(*) from content.daily_texts where day = '2027-01-01')::int, 1,
  'Nothing changed for the reader');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select count(*) from content.daily_texts)::int, 2, 'An admin sees drafts too');
select is(content.replace_daily_month('2027-01-15', '[
  {"day":"2027-01-05","verse_book":"JHN","verse_chapter":3,"verse_start":16,"verse_end":17,"status":"published"},
  {"day":"2027-01-06","devotional_title":"New every morning","devotional_passage":"Lamentations 3:22-23","devotional_body":"His mercies are new every single morning.","status":"draft"}
]'::jsonb), 2, 'An admin uploads a month');
select is((select array_agg(day order by day) from content.daily_texts),
  array['2027-01-05'::date, '2027-01-06'::date], 'Uploading replaces the whole month');
select throws_ok($$select content.replace_daily_month('2027-01-01',
  '[{"day":"2027-02-01","verse_book":"PSA","verse_chapter":1,"verse_start":1,"verse_end":1}]'::jsonb)$$,
  '22023', null, 'Every row must be in that month');
select throws_ok($$insert into content.daily_texts (day, verse_book, verse_chapter, verse_start, verse_end)
  values ('2027-03-01', 'PSA', 119, 1, 9)$$, '23514', null, 'A verse range has at most 4 verses');
select throws_ok($$insert into content.daily_texts (day, devotional_title) values ('2027-03-02', 'Only a title')$$,
  '23514', null, 'A devotional needs its title, passage and text together');

select * from finish();
rollback;
