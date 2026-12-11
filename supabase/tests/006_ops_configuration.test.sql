begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(5);

insert into ops.app_configuration (key, value, is_public) values ('internal.flag', 'true', false);
set local role anon;
select is((select count(*)::int from ops.app_configuration where key = 'internal.flag'), 0, 'Non-public configuration is hidden');
select is((select value from ops.app_configuration where key = 'auth.providers'),
  '{"email": true, "apple": false, "google": false}'::jsonb, 'Apple and Google sign-in are disabled');
select is((select value from ops.app_configuration where key = 'legal.document_versions'),
  '{"terms": "2026-12-11", "privacy_policy": "2026-12-11", "religious_data": "2026-12-11"}'::jsonb,
  'Current legal versions, including the explicit religious-data consent, are public');
select throws_ok($$insert into ops.app_configuration (key, value, is_public) values ('x.y', '1', true)$$, '42501', null, 'anon cannot write configuration');
reset role;
set local role authenticated;
select throws_ok($$update ops.app_configuration set value = '{}'$$, '42501', null, 'Users cannot change configuration');

select * from finish();
rollback;
