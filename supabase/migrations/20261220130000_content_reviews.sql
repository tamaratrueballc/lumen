-- Review desk (D-39): Paul approves texts (or asks for changes) in the admin panel. One row per
-- file: the latest decision, tied to a fingerprint of the text that was read, so a later edit
-- needs a new review. Admins only. A scheduled GitHub task reads the approvals through
-- ops.approved_reviews() and publishes those files. Additive migration.

create table ops.content_reviews (
  id uuid primary key default gen_random_uuid(),
  item_path text not null unique
    check (item_path ~ '^[a-z0-9][a-z0-9/_-]*\.md$' and item_path !~ '\.\.'),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  decision text not null check (decision in ('approved', 'changes_requested')),
  comment text check (char_length(comment) <= 2000),
  reviewer_id uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (decision = 'approved' or char_length(coalesce(comment, '')) > 0)
);
create trigger content_reviews_set_updated_at before update on ops.content_reviews
  for each row execute function ops.set_updated_at();

alter table ops.content_reviews enable row level security;
create policy "Admins: read" on ops.content_reviews for select to authenticated
  using ((select ops.is_admin()));
create policy "Admins: insert" on ops.content_reviews for insert to authenticated
  with check ((select ops.is_admin()));
create policy "Admins: update" on ops.content_reviews for update to authenticated
  using ((select ops.is_admin())) with check ((select ops.is_admin()));
create policy "Admins: delete" on ops.content_reviews for delete to authenticated
  using ((select ops.is_admin()));
grant select, insert, update, delete on ops.content_reviews to authenticated;
grant all on ops.content_reviews to service_role;

-- What the publishing task needs, and nothing more: which files were approved, for which
-- version of the text, and when. No comments, no reviewer.
create function ops.approved_reviews()
returns table (item_path text, content_hash text, approved_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select r.item_path, r.content_hash, (r.updated_at at time zone 'Europe/Madrid')::date
  from ops.content_reviews r
  where r.decision = 'approved'
  order by r.item_path;
$$;
revoke all on function ops.approved_reviews() from public;
grant execute on function ops.approved_reviews() to anon, authenticated, service_role;
