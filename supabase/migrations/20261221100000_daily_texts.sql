-- D-41: the verse of the day and the devotional for each date, uploaded month by month from
-- the admin panel's calendar. Everyone may read published days; only admins write.
-- A day without a row falls back to the list and the devotionals built into the app.
-- Additive migration.

create table content.daily_texts (
  id uuid primary key default gen_random_uuid(),
  day date not null unique,
  -- Verse of the day: a reference only (the words come from the reader's translation).
  verse_book text references content.canonical_books (book_code),
  verse_chapter smallint check (verse_chapter is null or verse_chapter > 0),
  verse_start smallint check (verse_start is null or verse_start > 0),
  verse_end smallint,
  -- Devotional: title, passage (as written, e.g. "Psalm 46:1-3") and body (Markdown subset).
  devotional_title text check (devotional_title is null or length(devotional_title) between 2 and 120),
  devotional_passage text check (devotional_passage is null or length(devotional_passage) between 3 and 60),
  devotional_body text check (devotional_body is null or length(devotional_body) between 20 and 20000),
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_texts_verse_whole check (
    (verse_book is null and verse_chapter is null and verse_start is null and verse_end is null)
    or (verse_book is not null and verse_chapter is not null and verse_start is not null
        and verse_end is not null and verse_end between verse_start and verse_start + 3)
  ),
  constraint daily_texts_devotional_whole check (
    (devotional_title is null) = (devotional_passage is null)
    and (devotional_title is null) = (devotional_body is null)
  ),
  constraint daily_texts_not_empty check (verse_book is not null or devotional_title is not null),
  constraint daily_texts_published_when check (status = 'draft' or published_at is not null)
);
create trigger daily_texts_set_updated_at before update on content.daily_texts
  for each row execute function ops.set_updated_at();

alter table content.daily_texts enable row level security;
create policy "Published days are public; admins see all" on content.daily_texts for select
  to anon, authenticated using (status = 'published' or (select ops.is_admin()));
create policy "Admins: insert days" on content.daily_texts for insert to authenticated
  with check ((select ops.is_admin()));
create policy "Admins: update days" on content.daily_texts for update to authenticated
  using ((select ops.is_admin())) with check ((select ops.is_admin()));
create policy "Admins: delete days" on content.daily_texts for delete to authenticated
  using ((select ops.is_admin()));

grant select on content.daily_texts to anon, authenticated;
grant insert, update, delete on content.daily_texts to authenticated;
grant all on content.daily_texts to service_role;

-- Replaces a whole month in one step: the month's rows are deleted and the given ones
-- inserted, or nothing changes. Runs as the caller, so RLS still requires an admin.
create function content.replace_daily_month(p_month date, p_rows jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  first_day date := date_trunc('month', p_month)::date;
  next_month date := (date_trunc('month', p_month) + interval '1 month')::date;
  inserted integer;
begin
  if not (select ops.is_admin()) then
    raise exception 'only admins can upload a month' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' then
    raise exception 'rows must be a list' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_rows) r
             where (r->>'day')::date < first_day or (r->>'day')::date >= next_month) then
    raise exception 'every day must be in the month' using errcode = '22023';
  end if;
  delete from content.daily_texts where day >= first_day and day < next_month;
  insert into content.daily_texts (day, verse_book, verse_chapter, verse_start, verse_end,
    devotional_title, devotional_passage, devotional_body, status, published_at)
  select (r->>'day')::date, r->>'verse_book', (r->>'verse_chapter')::smallint,
    (r->>'verse_start')::smallint, (r->>'verse_end')::smallint,
    r->>'devotional_title', r->>'devotional_passage', r->>'devotional_body',
    coalesce(r->>'status', 'draft'),
    case when r->>'status' = 'published' then now() end
  from jsonb_array_elements(p_rows) r;
  get diagnostics inserted = row_count;
  return inserted;
end;
$$;
revoke all on function content.replace_daily_month(date, jsonb) from public;
grant execute on function content.replace_daily_month(date, jsonb) to authenticated, service_role;
