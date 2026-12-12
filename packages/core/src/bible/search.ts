import { getBook, type Testament } from './books';
import type { BundledBook } from './bundle-format';

export type SearchScope = 'all' | 'OT' | 'NT';

/**
 * Lower-case, accent-free form used for matching. Keeps the same length as the input,
 * so match positions found in the normalized text point at the same characters in the
 * original (needed to show the matched words in bold).
 */
export function normalizeForSearch(text: string): string {
  let out = '';
  for (const ch of text) {
    const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
    let c = (base.length === 1 ? base : ch).toLowerCase();
    if (c === '’' || c === '‘' || c === 'ʼ') c = "'";
    // Characters that change length when lower-cased or stripped (rare) stay as they are.
    out += c.length === ch.length ? c : ch;
  }
  return out;
}

/** Words of a query, normalized; punctuation ignored. */
export function queryTerms(query: string): string[] {
  return normalizeForSearch(query)
    .split(/[^\p{L}\p{N}']+/u)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter((w) => w.length > 0);
}

export interface SearchHit {
  book: string;
  chapter: number;
  verse: number;
  text: string;
  /** [start, end) ranges in `text` to show in bold. */
  matches: [number, number][];
}

export interface SearchOptions {
  scope?: SearchScope;
  /** Stop after this many hits (default 200). */
  limit?: number;
}

function inScope(testament: Testament, scope: SearchScope): boolean {
  if (scope === 'all') return true;
  if (scope === 'NT') return testament === 'NT';
  // Deuterocanonical books (WEB, KJV apocrypha) belong with the Old Testament.
  return testament === 'OT' || testament === 'DC';
}

/**
 * Finds verses that contain every word of the query (any order, case- and accent-
 * insensitive). Words match at the start of a word, so "light" finds "lights" but
 * "ight" finds nothing. Books are searched in the order given (reading order).
 */
export function searchBooks(
  books: Iterable<BundledBook>,
  query: string,
  { scope = 'all', limit = 200 }: SearchOptions = {},
): { hits: SearchHit[]; truncated: boolean } {
  const terms = queryTerms(query);
  const hits: SearchHit[] = [];
  if (terms.length === 0) return { hits, truncated: false };
  const patterns = terms.map(
    (term) => new RegExp(`(?<![\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'gu'),
  );
  for (const book of books) {
    const info = getBook(book.code);
    if (!info || !inScope(info.testament, scope)) continue;
    for (const chapter of book.chapters) {
      for (const verse of chapter.v) {
        const norm = normalizeForSearch(verse.t);
        const matches: [number, number][] = [];
        let all = true;
        for (const re of patterns) {
          re.lastIndex = 0;
          let found = false;
          for (const m of norm.matchAll(re)) {
            found = true;
            matches.push([m.index, m.index + m[0].length]);
          }
          if (!found) {
            all = false;
            break;
          }
        }
        if (!all) continue;
        if (hits.length >= limit) return { hits, truncated: true };
        matches.sort((a, b) => a[0] - b[0]);
        hits.push({ book: book.code, chapter: chapter.n, verse: verse.n, text: verse.t, matches });
      }
    }
  }
  return { hits, truncated: false };
}
