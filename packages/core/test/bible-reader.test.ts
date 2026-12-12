import { describe, expect, it } from 'vitest';
import {
  firstChapterOf,
  hasChapter,
  isHighlightColor,
  nextChapter,
  normalizeForSearch,
  parseVerseKey,
  previousChapter,
  queryTerms,
  searchBooks,
  verseKey,
  type BundledBook,
  type BundleManifest,
} from '../src';

const books: BundleManifest['books'] = [
  { code: 'GEN', chapters: [1, 2] },
  { code: 'ESG', chapters: [10, 11] },
  { code: 'MAT', chapters: [1] },
];

describe('chapter navigation', () => {
  it('moves within and across books', () => {
    expect(nextChapter(books, { book: 'GEN', chapter: 1 })).toEqual({ book: 'GEN', chapter: 2 });
    expect(nextChapter(books, { book: 'GEN', chapter: 2 })).toEqual({ book: 'ESG', chapter: 10 });
    expect(previousChapter(books, { book: 'MAT', chapter: 1 })).toEqual({
      book: 'ESG',
      chapter: 11,
    });
  });
  it('stops at both ends and for unknown chapters', () => {
    expect(previousChapter(books, { book: 'GEN', chapter: 1 })).toBeNull();
    expect(nextChapter(books, { book: 'MAT', chapter: 1 })).toBeNull();
    expect(nextChapter(books, { book: 'GEN', chapter: 9 })).toBeNull();
  });
  it('knows which chapters exist and where a book starts', () => {
    expect(hasChapter(books, { book: 'ESG', chapter: 10 })).toBe(true);
    expect(hasChapter(books, { book: 'ESG', chapter: 1 })).toBe(false);
    expect(firstChapterOf(books, 'ESG')).toBe(10);
    expect(firstChapterOf(books, 'JHN')).toBeNull();
  });
});

describe('search', () => {
  const bible: BundledBook[] = [
    {
      code: 'PSA',
      chapters: [
        {
          n: 4,
          v: [
            {
              n: 8,
              t: 'I will lie down and sleep in peace, for You alone, O LORD, make me dwell in safety.',
            },
          ],
        },
      ],
    },
    {
      code: 'JHN',
      chapters: [
        {
          n: 14,
          v: [
            { n: 27, t: 'Peace I leave with you; My peace I give to you.' },
            { n: 28, t: 'You heard Me say, “I am going away.”' },
          ],
        },
      ],
    },
  ];

  it('normalizes case, accents and curly apostrophes without changing length', () => {
    const s = 'Él dijo: ‘Paz’ — Jesús’ PEACE';
    expect(normalizeForSearch(s)).toBe("el dijo: 'paz' — jesus' peace");
    expect(normalizeForSearch(s)).toHaveLength(s.length);
    expect(queryTerms('  Peace, ¡paz!  ')).toEqual(['peace', 'paz']);
  });

  it('finds verses with every word, and marks each match', () => {
    const { hits } = searchBooks(bible, 'peace');
    expect(hits.map((h) => `${h.book} ${h.chapter}:${h.verse}`)).toEqual(['PSA 4:8', 'JHN 14:27']);
    const john = hits[1]!;
    expect(john.matches.map(([a, b]) => john.text.slice(a, b))).toEqual(['Peace', 'peace']);
    expect(searchBooks(bible, 'peace sleep').hits).toHaveLength(1);
  });

  it('matches at the start of words only', () => {
    expect(searchBooks(bible, 'eace').hits).toHaveLength(0);
    expect(searchBooks(bible, 'safe').hits).toHaveLength(1);
  });

  it('filters by testament and stops at the limit', () => {
    expect(searchBooks(bible, 'peace', { scope: 'NT' }).hits).toHaveLength(1);
    expect(searchBooks(bible, 'peace', { scope: 'OT' }).hits[0]!.book).toBe('PSA');
    const limited = searchBooks(bible, 'peace', { limit: 1 });
    expect(limited.hits).toHaveLength(1);
    expect(limited.truncated).toBe(true);
    expect(searchBooks(bible, '  ').hits).toEqual([]);
  });

  it('treats regex characters in the query as text', () => {
    expect(() => searchBooks(bible, 'peace (')).not.toThrow();
  });
});

describe('highlights', () => {
  it('validates colours and round-trips verse keys', () => {
    expect(isHighlightColor('gold')).toBe(true);
    expect(isHighlightColor('red')).toBe(false);
    expect(parseVerseKey(verseKey('1JN', 3, 16))).toEqual({ book: '1JN', chapter: 3, verse: 16 });
    expect(parseVerseKey('nonsense')).toBeNull();
  });
});
