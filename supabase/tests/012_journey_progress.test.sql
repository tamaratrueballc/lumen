-- Psalms journey progress (D-34): each person reads and changes only their own days.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(8);

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'one@example.test', now()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'two@example.test', now());
insert into private.journey_progress (user_id, day, completed_on) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1, current_date);

select is((select relrowsecurity from pg_class where oid = 'private.journey_progress'::regclass), true,
  'Row-level security is on for journey progress');

set local role anon;
select throws_ok($$select * from private.journey_progress$$, '42501', null,
  'Anonymous visitors cannot read journey progress');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select count(*) from private.journey_progress)::int, 0, 'Someone else''s days are not visible');
select lives_ok($$insert into private.journey_progress (user_id, day, completed_on)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 23, current_date)$$, 'A person records a finished day');
select throws_ok($$insert into private.journey_progress (user_id, day, completed_on)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 2, current_date)$$, '42501', null,
  'Nobody records days for someone else');
select throws_ok($$insert into private.journey_progress (user_id, day, completed_on)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 151, current_date)$$, '23514', null,
  'There are 150 days');
select is(jsonb_array_length(private.export_my_data() -> 'journey_progress'), 1,
  'The export includes the journey');
delete from private.journey_progress where day = 1;
reset role;
select is((select count(*) from private.journey_progress where day = 1)::int, 1,
  'Deleting cannot touch someone else''s days');

select * from finish();
rollback;
