-- D-43: a song's cover is one of LUMEN's own illustrations, or empty; only admins set it.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(5);

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'admin@example.test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'reader@example.test');
insert into ops.admins (user_id, note) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'test admin');
insert into content.songs (id, title, artist, rights_holder, licence_source)
  values ('11111111-1111-1111-1111-111111111111', 'The Lord Is My Shepherd', 'Echoes of the Psalms',
          'Echoes of the Psalms', 'Made with SUNO Premier');

select is((select illustration from content.songs where id = '11111111-1111-1111-1111-111111111111'),
  null, 'A new song has no cover chosen: the app picks one');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$update content.songs set illustration = 'shepherd' where id = '11111111-1111-1111-1111-111111111111'$$,
  'The admin chooses one of the illustrations');
select throws_ok(
  $$update content.songs set illustration = 'https://example.com/x.jpg' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'Only the names of LUMEN''s illustrations are accepted');

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
update content.songs set illustration = 'harp' where id = '11111111-1111-1111-1111-111111111111';
reset role;
select is((select illustration from content.songs where id = '11111111-1111-1111-1111-111111111111'),
  'shepherd', 'Another user cannot change it');
select col_is_null('content', 'songs', 'illustration', 'The cover is optional');

select * from finish();
rollback;
