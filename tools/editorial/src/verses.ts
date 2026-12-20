import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  formatReference,
  parseDailyVerses,
  type BundledBook,
  type DailyVerseBundle,
  type EditorialStatus,
} from '@lumen/core';

/** Verse of the day (D-36): `content/verses/verse-of-the-day.md`. */
export const DAILY_VERSES_PATH = ['verses', 'verse-of-the-day.md'];

export interface DailyVersesResult {
  path: string;
  status?: EditorialStatus;
  bundle?: Omit<DailyVerseBundle, 'includesPending'>;
  errors: string[];
}

/** Reads the list and checks that every verse is in each translation shipped in the app. */
export function collectDailyVerses(contentDir: string, bibleDir: string): DailyVersesResult | null {
  const file = join(contentDir, ...DAILY_VERSES_PATH);
  if (!existsSync(file)) return null;
  const path = DAILY_VERSES_PATH.join('/');
  const r = parseDailyVerses(readFileSync(file, 'utf8'));
  if (!r.ok) return { path, errors: r.errors };
  const errors: string[] = [];
  for (const translation of ['bsb', 'web']) {
    const books = new Map<string, BundledBook | null>();
    for (const ref of r.references) {
      if (!books.has(ref.book)) {
        const p = join(bibleDir, translation, `${ref.book}.json`);
        books.set(
          ref.book,
          existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as BundledBook) : null,
        );
      }
      const chapter = books.get(ref.book)?.chapters.find((c) => c.n === ref.startChapter);
      for (let v = ref.startVerse!; v <= (ref.endVerse ?? ref.startVerse!); v++)
        if (!chapter?.v.some((x) => v >= x.n && v <= (x.e ?? x.n))) {
          errors.push(`${formatReference(ref)} is not in ${translation.toUpperCase()}`);
          break;
        }
    }
  }
  if (errors.length) return { path, errors };
  return {
    path,
    status: r.status,
    errors: [],
    bundle: {
      formatVersion: 1,
      ...(r.aiDrafted ? { aiDrafted: true as const } : {}),
      references: r.references,
    },
  };
}

/** Production: only a published list; otherwise the app keeps its single fallback verse. */
export function buildDailyVerses(
  result: DailyVersesResult | null,
  { production }: { production: boolean },
): { ok: true; bundle: DailyVerseBundle } | { ok: false; errors: string[] } {
  if (result?.errors.length)
    return { ok: false, errors: result.errors.map((e) => `${result.path}: ${e}`) };
  const shown =
    result?.bundle && (production ? result.status === 'published' : result.status !== 'draft');
  if (!shown || !result.bundle)
    return { ok: true, bundle: { formatVersion: 1, includesPending: false, references: [] } };
  return {
    ok: true,
    bundle: { ...result.bundle, includesPending: result.status === 'in_review' },
  };
}
