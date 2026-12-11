import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readUsfmFiles, SOURCES_DIR } from '../src/archive';
import { crossCheck, readVpl } from '../src/crosscheck';
import { planImport } from '../src/import';
import { SOURCES } from '../src/sources';

/**
 * Runs against the real downloaded sources when present (tools/import-bible/sources/).
 * Skipped in a fresh clone; run `pnpm bible:import import --dry-run` to download them.
 */
const EXPECTED = {
  BSB: {
    verses: 31086,
    sample: ['PSA', 119, 105, 'Your word is a lamp to my feet and a light to my path.'],
  },
  WEB: { verses: 38029, sample: ['JHN', 11, 35, 'Jesus wept.'] },
  KJV: {
    verses: 36822, // 66 books + the 14 books of the 1611 Apocrypha
    sample: [
      'JHN',
      3,
      16,
      '¶ For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
    ],
  },
} as const;

describe.each(Object.values(SOURCES))('$code source', (source) => {
  const archivePath = join(SOURCES_DIR, source.archiveFile);
  const run = existsSync(archivePath) ? it : it.skip;
  const plan = () => planImport(source, readUsfmFiles(new Uint8Array(readFileSync(archivePath))));

  run('parses every book with no validation errors and the expected verse count', () => {
    expect(plan().verseCount).toBe(EXPECTED[source.code].verses);
  });

  if (source.code === 'KJV') {
    run('includes the Apocrypha with the Rest of Esther numbered 10–16', () => {
      const books = plan().books;
      expect(books).toHaveLength(80);
      const esg = books.find((b) => b.code === 'ESG')!;
      expect(esg.chapters.map((c) => c.chapter)).toEqual([10, 11, 12, 13, 14, 15, 16]);
    });
  }

  run('reproduces a known verse exactly', () => {
    const [code, chapter, verse, text] = EXPECTED[source.code].sample;
    const book = plan().books.find((b) => b.code === code)!;
    expect(book.chapters[chapter - 1]!.verses.find((v) => v.verse === verse)!.text).toBe(text);
  });

  const vplPath = join(SOURCES_DIR, source.vplFile);
  (existsSync(archivePath) && existsSync(vplPath) ? it : it.skip)(
    "matches eBible.org's own plain-text export (letters and punctuation)",
    () => {
      const result = crossCheck(plan().books, readVpl(new Uint8Array(readFileSync(vplPath))));
      expect(result.missingFromReference).toEqual([]);
      expect(result.different.map((d) => d.ref)).toEqual([]);
    },
  );
});
