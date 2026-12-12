import { describe, expect, it } from 'vitest';
import { formatReference, parseReference, parseReferences, resolveBook } from '../src';

function ok(input: string) {
  const result = parseReference(input);
  if (!result.ok) throw new Error(`Expected ${input} to parse, got ${result.error}`);
  return result.reference;
}

describe('parseReference', () => {
  it.each([
    ['Ps 23:1', { book: 'PSA', startChapter: 23, startVerse: 1, endChapter: 23, endVerse: 1 }],
    ['John 3:16-18', { book: 'JHN', startChapter: 3, startVerse: 16, endChapter: 3, endVerse: 18 }],
    ['1 Cor 13', { book: '1CO', startChapter: 13, endChapter: 13 }],
    ['1Cor 13', { book: '1CO', startChapter: 13, endChapter: 13 }],
    [
      '1 Cor. 13:4–7',
      { book: '1CO', startChapter: 13, startVerse: 4, endChapter: 13, endVerse: 7 },
    ],
    ['I Corinthians 13', { book: '1CO', startChapter: 13, endChapter: 13 }],
    ['psalm 23', { book: 'PSA', startChapter: 23, endChapter: 23 }],
    ['Psalms 1-3', { book: 'PSA', startChapter: 1, endChapter: 3 }],
    ['Rom 8:38-9:2', { book: 'ROM', startChapter: 8, startVerse: 38, endChapter: 9, endVerse: 2 }],
    ['Gen 1.1', { book: 'GEN', startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 1 }],
    [
      'Song of Songs 2:4',
      { book: 'SNG', startChapter: 2, startVerse: 4, endChapter: 2, endVerse: 4 },
    ],
    ['Jude 3', { book: 'JUD', startChapter: 1, startVerse: 3, endChapter: 1, endVerse: 3 }],
    ['Jude 3-5', { book: 'JUD', startChapter: 1, startVerse: 3, endChapter: 1, endVerse: 5 }],
    ['Jude 1', { book: 'JUD', startChapter: 1, endChapter: 1 }],
    ['Philem 1:6', { book: 'PHM', startChapter: 1, startVerse: 6, endChapter: 1, endVerse: 6 }],
    [
      'Philippians 4:13',
      { book: 'PHP', startChapter: 4, startVerse: 13, endChapter: 4, endVerse: 13 },
    ],
    ['Rev 22:21', { book: 'REV', startChapter: 22, startVerse: 21, endChapter: 22, endVerse: 21 }],
    ['Tobit 1:1', { book: 'TOB', startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 1 }],
    [
      '  Matt   5 : 3 ',
      { book: 'MAT', startChapter: 5, startVerse: 3, endChapter: 5, endVerse: 3 },
    ],
  ])('parses %s', (input, expected) => {
    expect(ok(input)).toEqual(expected);
  });

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['Hezekiah 3:1', 'unknown_book'],
    ['Ph 2', 'ambiguous_book'],
    ['John', 'missing_chapter'],
    ['Ps 151', 'chapter_out_of_range'],
    ['John 0', 'chapter_out_of_range'],
    ['John 3:18-16', 'invalid_range'],
    ['John 4-3', 'invalid_range'],
    ['John 3:0', 'invalid_range'],
    ['John 3:16 and more', 'invalid_format'],
    ['16:3', 'invalid_format'],
  ])('rejects %j with %s', (input, error) => {
    const result = parseReference(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe(error);
  });

  it('returns candidates for ambiguous abbreviations', () => {
    const result = parseReference('Ph 2');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.candidates).toEqual(expect.arrayContaining(['PHP', 'PHM']));
  });

  it('prefers exact aliases over prefixes (Jud = Jude, not Judges)', () => {
    expect(ok('Jud 3').book).toBe('JUD');
    expect(ok('Judg 3').book).toBe('JDG');
  });
});

describe('parseReferences', () => {
  it('splits on semicolons', () => {
    const results = parseReferences('Ps 23; John 3:16; ; Nowhere 1');
    expect(results).toHaveLength(3);
    expect(results.map((r) => r.ok)).toEqual([true, true, false]);
  });
});

describe('resolveBook', () => {
  it('accepts USFM codes and unique prefixes', () => {
    const jhn = resolveBook('jhn');
    expect(jhn.ok && jhn.book.code).toBe('JHN');
    const php = resolveBook('Philip');
    expect(php.ok && php.book.code).toBe('PHP');
  });
});

describe('formatReference', () => {
  it.each([
    ['John 3:16-18', 'John 3:16–18'],
    ['1 Cor 13', '1 Corinthians 13'],
    ['Ps 23:1', 'Psalm 23:1'],
    ['Psalms 23', 'Psalm 23'],
    ['Rom 8:38-9:2', 'Romans 8:38–9:2'],
    ['Ps 1-3', 'Psalms 1–3'],
  ])('formats %s as %s', (input, expected) => {
    expect(formatReference(ok(input))).toBe(expected);
  });

  it('round-trips through the parser', () => {
    for (const input of ['John 3:16-18', '1 Cor 13', 'Rom 8:38-9:2', 'Jude 3']) {
      expect(ok(formatReference(ok(input)))).toEqual(ok(input));
    }
  });
});
