import type { BookLookup, BundledBook } from '@lumen/core';

/**
 * Bible books for checking texts in the panel (D-41): fetched from the panel's own address
 * (copied there at build time from the app's bundle) and kept in memory.
 */
const cache = new Map<string, BundledBook | null>();

async function fetchBook(translation: string, book: string): Promise<BundledBook | null> {
  const key = `${translation}/${book}`;
  if (cache.has(key)) return cache.get(key)!;
  let found: BundledBook | null = null;
  if (/^[A-Z]{2,5}$/.test(translation) && /^[A-Z0-9]{3}$/.test(book)) {
    try {
      const res = await fetch(`/bible/${translation.toLowerCase()}/${book}.json`);
      if (res.ok) found = (await res.json()) as BundledBook;
    } catch {
      found = null;
    }
  }
  cache.set(key, found);
  return found;
}

/** Loads the books listed, then answers lookups from memory (unknown ones are null). */
export async function loadBooks(
  needed: readonly { translation: string; book: string }[],
): Promise<BookLookup> {
  await Promise.all(needed.map((n) => fetchBook(n.translation, n.book)));
  return (translation, book) => cache.get(`${translation}/${book}`) ?? null;
}

/** The words of a reference in one translation, or '' when they are not available. */
export async function verseWords(
  translation: string,
  ref: { book: string; startChapter: number; startVerse?: number; endVerse?: number },
): Promise<string> {
  const book = await fetchBook(translation, ref.book);
  const chapter = book?.chapters.find((c) => c.n === ref.startChapter);
  if (!chapter || ref.startVerse === undefined) return '';
  const words: string[] = [];
  for (let v = ref.startVerse; v <= (ref.endVerse ?? ref.startVerse); v++) {
    const t = chapter.v.find((x) => v >= x.n && v <= (x.e ?? x.n))?.t;
    if (t && words[words.length - 1] !== t) words.push(t);
  }
  return words.join(' ');
}
