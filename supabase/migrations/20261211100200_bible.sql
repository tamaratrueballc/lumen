-- LUMEN · Phase 1 · Bible content.
-- Text is imported verbatim from the official public-domain sources (tools/import-bible).

-- Canonical book catalogue, independent of any translation. User data (notes,
-- highlights...) references these codes, never a translation.
create table content.canonical_books (
  id uuid primary key default gen_random_uuid(),
  book_code text not null unique check (book_code ~ '^[0-9A-Z]{3}$'),
  name text not null,
  canonical_order smallint not null unique check (canonical_order > 0),
  testament text not null check (testament in ('OT', 'DC', 'NT')),
  is_deuterocanonical boolean not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint canonical_books_deutero_matches_testament check (is_deuterocanonical = (testament = 'DC'))
);

create table content.bible_translations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{2,8}$'),
  name text not null,
  language text not null default 'en' check (language ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  license_id uuid not null references content.content_licenses (id) on delete restrict,
  source_url text not null check (source_url ~ '^https://'),
  -- ISO 3166-1 alpha-2 codes where this translation must not be shown (KJV: {GB}).
  excluded_countries text[] not null default '{}'
    check (array_to_string(excluded_countries, ',') ~ '^([A-Z]{2}(,[A-Z]{2})*)?$'),
  canon text not null check (canon in ('protestant', 'ecumenical')),
  -- Published: visible to app users. Requires a verified licence (trigger below).
  is_active boolean not null default false,
  sort_order smallint not null default 100,
  -- Provenance of the imported text.
  source_edition text,
  source_sha256 text check (source_sha256 ~ '^[0-9a-f]{64}$'),
  imported_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column content.bible_translations.excluded_countries is
  'Countries (ISO alpha-2, from the store storefront) where the translation is hidden. KJV = {GB} (Crown rights).';

create table content.bible_books (
  id uuid primary key default gen_random_uuid(),
  translation_id uuid not null references content.bible_translations (id) on delete cascade,
  book_code text not null references content.canonical_books (book_code),
  -- Name as given by the translation's own source (e.g. "Song of Solomon").
  name text not null,
  short_name text,
  canonical_order smallint not null,
  chapter_count smallint not null check (chapter_count > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (translation_id, book_code),
  unique (translation_id, canonical_order)
);

create table content.bible_chapters (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references content.bible_books (id) on delete cascade,
  chapter smallint not null check (chapter > 0),
  verse_count smallint not null check (verse_count > 0),
  -- Canonical inscription before verse 1 (Psalm titles, USFM \d). Part of the text, not an editorial heading.
  superscription text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, chapter)
);

create table content.bible_verses (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references content.bible_chapters (id) on delete cascade,
  -- Denormalised for direct lookups by reference.
  translation_id uuid not null references content.bible_translations (id) on delete cascade,
  book_code text not null references content.canonical_books (book_code),
  chapter smallint not null check (chapter > 0),
  verse smallint not null check (verse > 0),
  -- Last verse of a bridged verse ("15-16"), null for a single verse.
  verse_end smallint check (verse_end > verse),
  -- The verse text exactly as published, with markup removed (never paraphrased).
  text text not null check (length(text) > 0),
  -- Character ranges in `text` with presentation semantics: [{"start":0,"end":5,"style":"wj"}]
  -- styles: wj (words of Jesus), add (translator additions, KJV italics), nd (divine name).
  spans jsonb not null default '[]'::jsonb check (jsonb_typeof(spans) = 'array'),
  -- Editorial section heading(s) that precede this verse in the source, if any (not Scripture text).
  heading_before text,
  paragraph_start boolean not null default false,
  -- 0 = prose, 1..4 = poetry indentation level (USFM \q1..\q4).
  poetry_level smallint not null default 0 check (poetry_level between 0 and 4),
  search_vector tsvector generated always as (to_tsvector('content.english_unaccent'::regconfig, text)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (translation_id, book_code, chapter, verse)
);

create index bible_verses_chapter_id_idx on content.bible_verses (chapter_id);
create index bible_verses_search_idx on content.bible_verses using gin (search_vector);
create index bible_books_book_code_idx on content.bible_books (book_code);

-- Versification differences between a translation and the canonical (English/KJV) numbering.
-- Identity mappings are implicit; only differences are stored.
create table content.bible_verse_mappings (
  id uuid primary key default gen_random_uuid(),
  translation_id uuid not null references content.bible_translations (id) on delete cascade,
  book_code text not null references content.canonical_books (book_code),
  chapter smallint not null check (chapter > 0),
  verse smallint not null check (verse > 0),
  canonical_book_code text not null references content.canonical_books (book_code),
  canonical_chapter smallint not null check (canonical_chapter > 0),
  canonical_verse smallint check (canonical_verse > 0),
  -- absent: the canonical verse does not exist in this translation (e.g. omitted by modern texts)
  -- extra: the translation has a verse with no canonical equivalent
  -- renumbered: same text, different number
  mapping_type text not null check (mapping_type in ('absent', 'extra', 'renumbered')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (translation_id, book_code, chapter, verse, mapping_type)
);

create index bible_verse_mappings_canonical_idx
  on content.bible_verse_mappings (canonical_book_code, canonical_chapter, canonical_verse);

-- updated_at triggers
create trigger canonical_books_set_updated_at before update on content.canonical_books
  for each row execute function ops.set_updated_at();
create trigger bible_translations_set_updated_at before update on content.bible_translations
  for each row execute function ops.set_updated_at();
create trigger bible_books_set_updated_at before update on content.bible_books
  for each row execute function ops.set_updated_at();
create trigger bible_chapters_set_updated_at before update on content.bible_chapters
  for each row execute function ops.set_updated_at();
create trigger bible_verses_set_updated_at before update on content.bible_verses
  for each row execute function ops.set_updated_at();
create trigger bible_verse_mappings_set_updated_at before update on content.bible_verse_mappings
  for each row execute function ops.set_updated_at();

-- A translation can only be published with a verified licence.
create or replace function content.bible_translations_require_verified_license()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_active then
    perform content.assert_license_verified(new.license_id);
  end if;
  return new;
end;
$$;

create trigger bible_translations_require_verified_license
  before insert or update of is_active, license_id on content.bible_translations
  for each row execute function content.bible_translations_require_verified_license();

-- A verified licence cannot be downgraded while published content depends on it.
create or replace function content.content_licenses_protect_published()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'verified' and new.status <> 'verified' and exists (
    select 1 from content.bible_translations t where t.license_id = old.id and t.is_active
  ) then
    raise exception 'Licence % is used by published content; unpublish it first', old.source_key
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger content_licenses_protect_published
  before update of status on content.content_licenses
  for each row execute function content.content_licenses_protect_published();

-- Row Level Security: everyone may read published content; nobody but the service role writes.
alter table content.canonical_books enable row level security;
alter table content.bible_translations enable row level security;
alter table content.bible_books enable row level security;
alter table content.bible_chapters enable row level security;
alter table content.bible_verses enable row level security;
alter table content.bible_verse_mappings enable row level security;

create policy "Canonical books are public" on content.canonical_books
  for select to anon, authenticated using (true);

create policy "Published translations are public" on content.bible_translations
  for select to anon, authenticated using (is_active);

create policy "Books of published translations are public" on content.bible_books
  for select to anon, authenticated
  using (exists (select 1 from content.bible_translations t where t.id = translation_id and t.is_active));

create policy "Chapters of published translations are public" on content.bible_chapters
  for select to anon, authenticated
  using (exists (
    select 1 from content.bible_books b join content.bible_translations t on t.id = b.translation_id
    where b.id = book_id and t.is_active
  ));

create policy "Verses of published translations are public" on content.bible_verses
  for select to anon, authenticated
  using (exists (select 1 from content.bible_translations t where t.id = translation_id and t.is_active));

create policy "Mappings of published translations are public" on content.bible_verse_mappings
  for select to anon, authenticated
  using (exists (select 1 from content.bible_translations t where t.id = translation_id and t.is_active));

grant select on content.canonical_books, content.bible_translations, content.bible_books,
  content.bible_chapters, content.bible_verses, content.bible_verse_mappings to anon, authenticated;
grant all on content.canonical_books, content.bible_translations, content.bible_books,
  content.bible_chapters, content.bible_verses, content.bible_verse_mappings to service_role;
