import {
  searchBooks,
  type BundledBook,
  type BundledChapter,
  type BundleManifest,
  type SearchOptions,
} from '@lumen/core';
import { useSettingsStore } from '@/lib/settings-store';
import { BUNDLED_BOOKS, BUNDLED_MANIFESTS } from './bundled';

/** Translation used when the chosen one is not on this device (KJV until downloads exist). */
export const FALLBACK_TRANSLATION = 'BSB';

export function isOnDevice(code: string): boolean {
  return code in BUNDLED_MANIFESTS;
}

export function getManifest(code: string): BundleManifest | null {
  return BUNDLED_MANIFESTS[code] ?? null;
}

const books = new Map<string, BundledBook>();

/** Loads a book of the bundled text (once; later calls are instant). */
export function loadBook(code: string, book: string): BundledBook | null {
  const key = `${code}.${book}`;
  const cached = books.get(key);
  if (cached) return cached;
  const load = BUNDLED_BOOKS[code]?.[book];
  if (!load) return null;
  const loaded = load();
  books.set(key, loaded);
  return loaded;
}

export function loadChapter(code: string, book: string, chapter: number): BundledChapter | null {
  return loadBook(code, book)?.chapters.find((c) => c.n === chapter) ?? null;
}

/** Text of one verse, or null if this translation does not have it. */
export function verseText(code: string, book: string, chapter: number, verse: number) {
  const v = loadChapter(code, book, chapter)?.v.find((x) => verse >= x.n && verse <= (x.e ?? x.n));
  return v?.t ?? null;
}

/**
 * Searches a whole translation. Runs after a short pause so the screen can show that it
 * is searching; the first search also loads every book, later ones reuse them.
 */
export async function searchTranslation(code: string, query: string, options?: SearchOptions) {
  await new Promise((resolve) => setTimeout(resolve, 0));
  const manifest = getManifest(code);
  if (!manifest) return { hits: [], truncated: false };
  function* all() {
    for (const b of manifest!.books) {
      const book = loadBook(code, b.code);
      if (book) yield book;
    }
  }
  return searchBooks(all(), query, options);
}

/**
 * The translation the reader shows: the user's choice if its text is on this device,
 * otherwise BSB (and `substituted` tells the screen to say so).
 */
export function useReaderTranslation(): { code: string; chosen: string; substituted: boolean } {
  const chosen = useSettingsStore((s) => s.translationCode);
  const onDevice = isOnDevice(chosen);
  return { code: onDevice ? chosen : FALLBACK_TRANSLATION, chosen, substituted: !onDevice };
}
