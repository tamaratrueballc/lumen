import { BOOKS, getBook, type BookInfo } from './books';

/**
 * A Bible reference, always stored by book/chapter/verse — never by translation —
 * so notes, highlights and bookmarks survive a change of translation.
 */
export interface BibleReference {
  /** USFM book code, e.g. `JHN`. */
  book: string;
  startChapter: number;
  /** Omitted when the reference covers whole chapters ("1 Cor 13"). */
  startVerse?: number;
  endChapter: number;
  endVerse?: number;
}

export type ReferenceErrorCode =
  | 'empty'
  | 'unknown_book'
  | 'ambiguous_book'
  | 'missing_chapter'
  | 'invalid_format'
  | 'chapter_out_of_range'
  | 'invalid_range';

export type ParseResult =
  | { ok: true; reference: BibleReference }
  | { ok: false; error: ReferenceErrorCode; input: string; candidates?: string[] };

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[.\s]+/g, '');
}

const NAME_INDEX: ReadonlyMap<string, string> = (() => {
  const index = new Map<string, string>();
  for (const book of BOOKS) {
    for (const name of [book.code, book.name, ...book.aliases]) {
      index.set(normalizeName(name), book.code);
    }
  }
  return index;
})();

/** Resolves an English book name or abbreviation to a USFM code. */
export function resolveBook(
  name: string,
):
  | { ok: true; book: BookInfo }
  | { ok: false; error: 'unknown_book' | 'ambiguous_book'; candidates?: string[] } {
  const key = normalizeName(name);
  if (key.length === 0) return { ok: false, error: 'unknown_book' };
  const exact = NAME_INDEX.get(key);
  if (exact) return { ok: true, book: getBook(exact)! };
  if (key.length < 2) return { ok: false, error: 'unknown_book' };
  // Unique prefix match on full names and aliases ("Philip" → Philippians).
  const matches = new Set<string>();
  for (const [indexed, code] of NAME_INDEX) {
    if (indexed.startsWith(key)) matches.add(code);
  }
  if (matches.size === 1) {
    const [code] = [...matches];
    return { ok: true, book: getBook(code!)! };
  }
  if (matches.size > 1) return { ok: false, error: 'ambiguous_book', candidates: [...matches] };
  return { ok: false, error: 'unknown_book' };
}

// "<book> <chapter>[:<verse>][-<[chapter:]verse|chapter>]"
// The book part may start with a digit or roman numeral ("1 Cor", "II Kings").
const REFERENCE_PATTERN =
  /^\s*(?<book>(?:[1-4]|i{1,3}|iv)?\s*[a-z][a-z.\s()]*?)\s*(?<c1>\d+)?(?:\s*[:.]\s*(?<v1>\d+))?(?:\s*[-–—]\s*(?<a>\d+)(?:\s*[:.]\s*(?<b>\d+))?)?\s*$/i;

/**
 * Parses a single English Bible reference such as "Ps 23:1", "John 3:16-18",
 * "1 Cor 13", "Rom 8:38–9:2" or "Jude 3" (verse of a one-chapter book).
 * Verse numbers are validated against real data later, by the reader.
 */
export function parseReference(input: string): ParseResult {
  const trimmed = input.trim();
  if (trimmed.length === 0) return { ok: false, error: 'empty', input };

  const match = REFERENCE_PATTERN.exec(trimmed);
  if (!match?.groups) return { ok: false, error: 'invalid_format', input };
  const { book: bookName, c1, v1, a, b } = match.groups;

  const resolved = resolveBook(bookName ?? '');
  if (!resolved.ok) {
    return resolved.candidates
      ? { ok: false, error: resolved.error, input, candidates: resolved.candidates }
      : { ok: false, error: resolved.error, input };
  }
  const book = resolved.book;

  if (c1 === undefined) return { ok: false, error: 'missing_chapter', input };
  let startChapter = Number(c1);
  let startVerse = v1 === undefined ? undefined : Number(v1);
  let endChapter = startChapter;
  let endVerse = startVerse;

  // One-chapter books: "Jude 3" means verse 3, "Jude 3-5" verses 3–5.
  if (book.chapters === 1 && startVerse === undefined && !(startChapter === 1 && a === undefined)) {
    startVerse = startChapter;
    startChapter = 1;
    endChapter = 1;
    endVerse = startVerse;
    if (a !== undefined && b === undefined) endVerse = Number(a);
    else if (a !== undefined) return { ok: false, error: 'invalid_format', input };
  } else if (a !== undefined) {
    if (b !== undefined) {
      // "Rom 8:38-9:2"
      if (startVerse === undefined) return { ok: false, error: 'invalid_format', input };
      endChapter = Number(a);
      endVerse = Number(b);
    } else if (startVerse !== undefined) {
      // "John 3:16-18"
      endVerse = Number(a);
    } else {
      // "Ps 1-3" (chapter range)
      endChapter = Number(a);
    }
  }

  for (const chapter of [startChapter, endChapter]) {
    if (chapter < 1 || chapter > book.chapters) {
      return { ok: false, error: 'chapter_out_of_range', input };
    }
  }
  if ((startVerse !== undefined && startVerse < 1) || (endVerse !== undefined && endVerse < 1)) {
    return { ok: false, error: 'invalid_range', input };
  }
  if (
    endChapter < startChapter ||
    (endChapter === startChapter && (endVerse ?? 0) < (startVerse ?? 0))
  ) {
    return { ok: false, error: 'invalid_range', input };
  }

  const reference: BibleReference = { book: book.code, startChapter, endChapter };
  if (startVerse !== undefined) reference.startVerse = startVerse;
  if (endVerse !== undefined) reference.endVerse = endVerse;
  return { ok: true, reference };
}

/** Parses a list of references separated by semicolons: "Ps 23; John 3:16". */
export function parseReferences(input: string): ParseResult[] {
  return input
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map(parseReference);
}

/** Formats a reference in English: "John 3:16–18", "1 Corinthians 13", "Romans 8:38–9:2". */
export function formatReference(ref: BibleReference, bookName?: string): string {
  // English usage: "Psalm 23" for one psalm, "Psalms 1–3" for several.
  const singlePsalm = ref.book === 'PSA' && ref.startChapter === ref.endChapter;
  const name = bookName ?? (singlePsalm ? 'Psalm' : (getBook(ref.book)?.name ?? ref.book));
  const dash = '–';
  const start =
    ref.startVerse === undefined ? `${ref.startChapter}` : `${ref.startChapter}:${ref.startVerse}`;
  if (ref.endChapter === ref.startChapter) {
    if (
      ref.startVerse === undefined ||
      ref.endVerse === undefined ||
      ref.endVerse === ref.startVerse
    ) {
      return `${name} ${start}`;
    }
    return `${name} ${start}${dash}${ref.endVerse}`;
  }
  const end =
    ref.endVerse === undefined ? `${ref.endChapter}` : `${ref.endChapter}:${ref.endVerse}`;
  return `${name} ${start}${dash}${end}`;
}
