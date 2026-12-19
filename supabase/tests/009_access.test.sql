-- Access to the paid part (D-30): store subscriptions, invitations by confirmed email, admins.
-- People see only their own access; only admins manage invitations.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(17);

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner@example.test', now()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Friend@Example.test', now()),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'subscriber@example.test', now()),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'impostor@example.test', null),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'nobody@example.test', now());
insert into ops.admins (user_id) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
insert into private.entitlements (user_id, store, product_id, period, expires_at) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'test', 'lumen_plus_monthly', 'trial', now() + interval '7 days');

select is((select relrowsecurity from pg_class where oid = 'ops.access_grants'::regclass), true,
  'Row-level security is on for invitations');
select is((select relrowsecurity from pg_class where oid = 'private.entitlements'::regclass), true,
  '… and for store subscriptions');

set local role anon;
select is(ops.my_access() ->> 'premium', 'false', 'Without an account there is no paid access');

-- The owner (an admin) invites a friend.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is(ops.my_access() ->> 'source', 'admin', 'Admins have access');
insert into ops.access_grants (email, note, granted_by)
  values ('friend@example.test', 'Friend', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select throws_ok($$insert into ops.access_grants (email) values ('Upper@Example.test')$$,
  '23514', null, 'Invitation emails are stored in lower case');
select throws_ok($$insert into ops.access_grants (email) values ('not-an-email')$$,
  '23514', null, 'An invitation needs a real email address');
select is((select count(*)::int from ops.access_grants), 1, 'The admin sees the invitations');

-- The friend signs in with the invited address (in any letter case).
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(ops.my_access() ->> 'source', 'invitation', 'An invited, confirmed email has access');
select is((select count(*)::int from ops.access_grants), 0, 'Invited people cannot see the invitation list');
select throws_ok($$insert into ops.access_grants (email) values ('another@example.test')$$,
  '42501', null, 'Only admins can invite');

-- A store subscriber reads their own row only.
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select is(ops.my_access() ->> 'trial', 'true', 'A subscriber in the free trial has access');
select is((select count(*)::int from private.entitlements), 1, 'A subscriber sees their own subscription');
select throws_ok($$update private.entitlements set expires_at = now() + interval '10 years'$$,
  '42501', null, 'Nobody can extend their own subscription');

-- Others see nothing and have no access.
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}', true);
select is((select count(*)::int from private.entitlements), 0, 'Nobody sees other people''s subscriptions');
select is(ops.my_access() ->> 'premium', 'false', 'Without a subscription or invitation there is no access');

-- An unconfirmed address cannot borrow an invitation.
reset role;
insert into ops.access_grants (email) values ('impostor@example.test');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select is(ops.my_access() ->> 'premium', 'false', 'An invitation needs the email to be confirmed');

-- An ended invitation no longer counts.
reset role;
update ops.access_grants set ends_on = current_date - 1 where email = 'friend@example.test';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select is(ops.my_access() ->> 'premium', 'false', 'An invitation ends on its end date');

select * from finish();
rollback;
