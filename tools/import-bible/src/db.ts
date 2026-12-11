import pg from 'pg';
import type { ImportPlan, VerseMapping } from './import';

export const DEFAULT_DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

/** Refuses non-local databases unless explicitly allowed, so a typo can't touch production. */
export async function connect(url: string, allowRemote: boolean): Promise<pg.Client> {
  const host = new URL(url).hostname;
  const local = ['127.0.0.1', 'localhost', '::1', ''].includes(host);
  if (!local && !allowRemote) {
    throw new Error(
      `Refusing to write to non-local database host "${host}". Pass --allow-remote if you really mean it.`,
    );
  }
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  return client;
}

const BATCH = 1000;

export async function writeImport(
  client: pg.Client,
  plan: ImportPlan,
  mappings: VerseMapping[],
  provenance: { sourceSha256: string; edition: string },
): Promise<void> {
  const { source, books } = plan;
  await client.query('begin');
  try {
    const t = await client.query<{ id: string }>(
      'select id from content.bible_translations where code = $1 for update',
      [source.code],
    );
    const translationId = t.rows[0]?.id;
    if (!translationId)
      throw new Error(`Translation ${source.code} is not registered (run the migrations first).`);

    // Re-import replaces this translation's text atomically.
    await client.query('delete from content.bible_books where translation_id = $1', [
      translationId,
    ]);
    await client.query('delete from content.bible_verse_mappings where translation_id = $1', [
      translationId,
    ]);

    for (const [index, book] of books.entries()) {
      const b = await client.query<{ id: string }>(
        `insert into content.bible_books (translation_id, book_code, name, short_name, canonical_order, chapter_count)
         select $1, $2, $3, $4, cb.canonical_order, $5 from content.canonical_books cb where cb.book_code = $2
         returning id`,
        [translationId, book.code, book.name, book.shortName ?? null, book.chapters.length],
      );
      const bookId = b.rows[0]?.id;
      if (!bookId) throw new Error(`Book ${book.code} is not in content.canonical_books`);

      const chapters = await client.query<{ id: string; chapter: number }>(
        `insert into content.bible_chapters (book_id, chapter, verse_count, superscription)
         select $1, * from unnest($2::smallint[], $3::smallint[], $4::text[])
         returning id, chapter`,
        [
          bookId,
          book.chapters.map((c) => c.chapter),
          book.chapters.map((c) => c.verses.length),
          book.chapters.map((c) => c.superscription ?? null),
        ],
      );
      const chapterIds = new Map(chapters.rows.map((r) => [Number(r.chapter), r.id]));

      const rows = book.chapters.flatMap((c) => c.verses.map((v) => ({ c, v })));
      for (let i = 0; i < rows.length; i += BATCH) {
        const slice = rows.slice(i, i + BATCH);
        await client.query(
          `insert into content.bible_verses
             (chapter_id, translation_id, book_code, chapter, verse, verse_end, text, spans, heading_before, paragraph_start, poetry_level)
           select chapter_id, $1, $2, chapter, verse, verse_end, text, spans, heading_before, paragraph_start, poetry_level
           from unnest($3::uuid[], $4::smallint[], $5::smallint[], $6::smallint[], $7::text[], $8::jsonb[], $9::text[], $10::boolean[], $11::smallint[])
             as v(chapter_id, chapter, verse, verse_end, text, spans, heading_before, paragraph_start, poetry_level)`,
          [
            translationId,
            book.code,
            slice.map(({ c }) => chapterIds.get(c.chapter)),
            slice.map(({ c }) => c.chapter),
            slice.map(({ v }) => v.verse),
            slice.map(({ v }) => v.verseEnd ?? null),
            slice.map(({ v }) => v.text),
            slice.map(({ v }) => JSON.stringify(v.spans)),
            slice.map(({ v }) => v.headingBefore ?? null),
            slice.map(({ v }) => v.paragraphStart),
            slice.map(({ v }) => v.poetryLevel),
          ],
        );
      }
      if (process.stdout.isTTY)
        process.stdout.write(`\r  ${source.code}: ${index + 1}/${books.length} books`);
    }
    if (process.stdout.isTTY) process.stdout.write('\n');

    if (mappings.length > 0) {
      await client.query(
        `insert into content.bible_verse_mappings
           (translation_id, book_code, chapter, verse, canonical_book_code, canonical_chapter, canonical_verse, mapping_type, notes)
         select $1, book, chapter, verse, book, chapter, case when kind = 'absent' then verse end, kind,
                case when kind = 'absent' then 'Not present in this translation''s source text' else 'No equivalent in the canonical (KJV) numbering' end
         from unnest($2::text[], $3::smallint[], $4::smallint[], $5::text[]) as m(book, chapter, verse, kind)`,
        [
          translationId,
          mappings.map((m) => m.book),
          mappings.map((m) => m.chapter),
          mappings.map((m) => m.verse),
          mappings.map((m) => m.type),
        ],
      );
    }

    await client.query(
      `update content.bible_translations
          set source_sha256 = $2, source_edition = $3, imported_at = now()
        where id = $1`,
      [translationId, provenance.sourceSha256, provenance.edition],
    );
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  }
}

export async function recordLicenseEvidence(
  client: pg.Client,
  licenseKey: string,
  evidence: { sha256: string; retrievedAt: Date },
) {
  await client.query(
    'update content.content_licenses set evidence_sha256 = $2, evidence_retrieved_at = $3 where source_key = $1',
    [licenseKey, evidence.sha256, evidence.retrievedAt],
  );
}

/** A person confirms they have read the licence. Optionally publishes the translation. */
export async function verifyLicense(
  client: pg.Client,
  licenseKey: string,
  code: string,
  reviewer: string,
  publish: boolean,
) {
  await client.query('begin');
  try {
    const res = await client.query(
      `update content.content_licenses set status = 'verified', verified_by = $2, verified_at = now()
        where source_key = $1 returning id`,
      [licenseKey, reviewer],
    );
    if (res.rowCount !== 1) throw new Error(`Licence ${licenseKey} not found`);
    if (publish) {
      const imported = await client.query(
        'select imported_at from content.bible_translations where code = $1',
        [code],
      );
      if (!imported.rows[0]?.imported_at)
        throw new Error(`${code} has not been imported yet; import it before publishing.`);
      await client.query('update content.bible_translations set is_active = true where code = $1', [
        code,
      ]);
    }
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  }
}

export async function status(client: pg.Client) {
  const { rows } = await client.query(
    `select t.code, t.is_active, l.status as license_status, l.verified_by, t.imported_at,
            (select count(*) from content.bible_books b where b.translation_id = t.id) as books,
            (select count(*) from content.bible_verses v where v.translation_id = t.id) as verses,
            (select count(*) from content.bible_verse_mappings m where m.translation_id = t.id) as mappings,
            t.excluded_countries
       from content.bible_translations t join content.content_licenses l on l.id = t.license_id
      order by t.sort_order`,
  );
  return rows;
}
