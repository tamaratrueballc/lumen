import { describe, expect, it } from 'vitest';
import { cueAt, cueFromRow, parseCueVerse, rowFromCue, validCues, type LyricCue } from '../src';

const sections = [
  { label: 'Verse 1', lines: ['The Lord is my shepherd', 'I shall not want'] },
  { label: 'Chorus', lines: ['Goodness and mercy'] },
];

describe('synced lyrics', () => {
  const cues: LyricCue[] = [
    { at: 30, line: 2, text: 'Goodness and mercy', verse: { book: 'PSA', chapter: 23, verse: 6 } },
    {
      at: 12.5,
      line: 0,
      text: 'The Lord is my shepherd',
      verse: { book: 'PSA', chapter: 23, verse: 1 },
    },
    { at: 18, line: 1, text: 'I shall not want (old words)' },
  ];

  it('keeps only cues that still match the lyrics, in time order', () => {
    expect(validCues(cues, sections).map((c) => c.line)).toEqual([0, 2]);
  });

  it('finds the line being sung', () => {
    const valid = validCues(cues, sections);
    expect(cueAt(valid, 5)).toBeNull();
    expect(cueAt(valid, 12.5)?.line).toBe(0);
    expect(cueAt(valid, 29.9)?.line).toBe(0);
    expect(cueAt(valid, 200)?.verse).toEqual({ book: 'PSA', chapter: 23, verse: 6 });
  });

  it('reads and writes database rows', () => {
    const row = rowFromCue(cues[1]!);
    expect(row).toEqual({
      line_index: 0,
      line_text: 'The Lord is my shepherd',
      starts_at_ms: 12500,
      book_code: 'PSA',
      chapter: 23,
      verse: 1,
    });
    expect(cueFromRow(row)).toEqual(cues[1]);
    expect(
      cueFromRow({ ...row, book_code: null, chapter: null, verse: null }).verse,
    ).toBeUndefined();
  });

  it('reads the verse the owner types', () => {
    const ctx = { book: 'PSA', chapter: 23 };
    expect(parseCueVerse('', ctx)).toBe('none');
    expect(parseCueVerse('4', ctx)).toEqual({ book: 'PSA', chapter: 23, verse: 4 });
    expect(parseCueVerse('24:1', ctx)).toEqual({ book: 'PSA', chapter: 24, verse: 1 });
    expect(parseCueVerse('John 3:16', ctx)).toEqual({ book: 'JHN', chapter: 3, verse: 16 });
    expect(parseCueVerse('John 3:16-18', ctx)).toBeNull();
    expect(parseCueVerse('nonsense', ctx)).toBeNull();
  });
});
