import { getBook } from '@lumen/core';
import { parseUsfmBook, type ParsedBook } from './usfm';
import { validateBook, type ValidationIssue } from './validate';
import type { BibleSource } from './sources';

export interface ImportPlan {
  source: BibleSource;
  books: ParsedBook[];
  issues: ValidationIssue[];
  verseCount: number;
}

/** Parses and validates every configured book. Throws on any validation error. */
export function planImport(source: BibleSource, files: Map<string, string>): ImportPlan {
  const books: ParsedBook[] = [];
  const issues: ValidationIssue[] = [];
  for (const code of source.books) {
    const text = files.get(code);
    if (!text) {
      issues.push({ level: 'error', message: `${code}: missing from the ${source.code} archive` });
      continue;
    }
    const book = parseUsfmBook(text);
    if (book.code !== code)
      issues.push({ level: 'error', message: `${code}: file declares ${book.code}` });
    issues.push(...validateBook(book, source.chapterRanges?.[code]));
    books.push(book);
  }
  const errors = issues.filter((i) => i.level === 'error');
  if (errors.length > 0) {
    throw new Error(
      `${source.code}: ${errors.length} validation error(s):\n${errors.map((e) => `  - ${e.message}`).join('\n')}`,
    );
  }
  books.sort((a, b) => getBook(a.code)!.order - getBook(b.code)!.order);
  const verseCount = books.reduce(
    (n, b) => n + b.chapters.reduce((m, c) => m + c.verses.length, 0),
    0,
  );
  return { source, books, issues, verseCount };
}

export interface VerseMapping {
  book: string;
  chapter: number;
  verse: number;
  type: 'absent' | 'extra';
}

/** Verse numbers present per book/chapter (bridges count every covered verse). */
function verseSet(books: ParsedBook[]): Map<string, Set<number>> {
  const out = new Map<string, Set<number>>();
  for (const book of books) {
    for (const chapter of book.chapters) {
      const set = new Set<number>();
      for (const v of chapter.verses)
        for (let n = v.verse; n <= (v.verseEnd ?? v.verse); n += 1) set.add(n);
      out.set(`${book.code} ${chapter.chapter}`, set);
    }
  }
  return out;
}

/**
 * Differences against the canonical English (KJV) versification, for the 66 shared books.
 * e.g. BSB omits Matthew 17:21 → { MAT 17:21 absent }.
 */
export function computeMappings(
  translation: ParsedBook[],
  reference: ParsedBook[],
): VerseMapping[] {
  const ours = verseSet(translation);
  const ref = verseSet(reference.filter((b) => !getBook(b.code)?.isDeuterocanonical));
  const mappings: VerseMapping[] = [];
  for (const [key, refVerses] of ref) {
    const [book, chapterText] = key.split(' ') as [string, string];
    const chapter = Number(chapterText);
    const mine = ours.get(key);
    if (!mine) continue; // book/chapter not in this translation: handled by canon checks
    for (const v of refVerses)
      if (!mine.has(v)) mappings.push({ book, chapter, verse: v, type: 'absent' });
    for (const v of mine)
      if (!refVerses.has(v)) mappings.push({ book, chapter, verse: v, type: 'extra' });
  }
  return mappings.sort(
    (a, b) =>
      getBook(a.book)!.order - getBook(b.book)!.order || a.chapter - b.chapter || a.verse - b.verse,
  );
}
