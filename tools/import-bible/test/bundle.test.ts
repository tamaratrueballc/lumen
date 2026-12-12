import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { BundleManifest } from '@lumen/core';
import { readUsfmFiles, SOURCES_DIR } from '../src/archive';
import { loadersSource, toBundledBook } from '../src/bundle';
import { planImport } from '../src/import';
import { SOURCES } from '../src/sources';
import { parseUsfmBook } from '../src/usfm';

const ASSETS = join(import.meta.dirname, '..', '..', '..', 'apps', 'mobile', 'assets', 'bible');

describe('toBundledBook', () => {
  it('keeps text, spans, headings, paragraphs and poetry exactly', () => {
    const book = parseUsfmBook(
      '\\id PSA\n\\h Psalms\n\\c 23\n\\d A Psalm of David.\n\\q1\n\\v 1 The \\nd LORD\\nd* is my shepherd;\n\\q2 I shall not want.\n\\s1 Heading\n\\p\n\\v 2 He makes me lie down.\n',
    );
    const out = toBundledBook(book);
    const [v1, v2] = out.chapters[0]!.v;
    expect(out.chapters[0]!.sup).toBe('A Psalm of David.');
    expect(v1!.t).toBe(book.chapters[0]!.verses[0]!.text);
    expect(v1!.s).toEqual([[4, 8, 'nd']]);
    expect(v1!.q).toBe(1);
    expect(v2).toMatchObject({ n: 2, h: 'Heading', p: 1 });
    expect(v2!.q).toBeUndefined();
  });
});

describe('loadersSource', () => {
  it('lists every book with a static require', () => {
    const manifest = {
      translation: 'BSB',
      books: [{ code: '1JN', chapters: [1] }],
    } as unknown as BundleManifest;
    const src = loadersSource([manifest], '../assets');
    expect(src).toContain("'1JN': () => require('../assets/bsb/1JN.json')");
    expect(src).toContain('GENERATED');
  });
});

/** The text committed in the app must be exactly what the official sources produce today. */
describe.each(Object.values(SOURCES).filter((s) => s.inApp))(
  '$code bundle in the app',
  (source) => {
    const archive = join(SOURCES_DIR, source.archiveFile);
    it.skipIf(!existsSync(archive))('is identical to the source archive', () => {
      const plan = planImport(source, readUsfmFiles(new Uint8Array(readFileSync(archive))));
      const dir = join(ASSETS, source.code.toLowerCase());
      const manifest = JSON.parse(
        readFileSync(join(dir, 'manifest.json'), 'utf8'),
      ) as BundleManifest;
      expect(manifest.verseCount).toBe(plan.verseCount);
      for (const book of plan.books) {
        const shipped: unknown = JSON.parse(readFileSync(join(dir, `${book.code}.json`), 'utf8'));
        expect(shipped).toEqual(JSON.parse(JSON.stringify(toBundledBook(book))));
      }
    });
  },
);

it('KJV is not shipped inside the app (UK Crown rights)', () => {
  expect(SOURCES.KJV.inApp).toBe(false);
  expect(existsSync(join(ASSETS, 'kjv'))).toBe(false);
});
