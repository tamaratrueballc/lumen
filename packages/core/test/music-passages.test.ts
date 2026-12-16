import { describe, expect, it } from 'vitest';
import {
  formatReference,
  passageFromForm,
  passageFromRow,
  songsForChapter,
  trackPassages,
  passageTouchesChapter,
  rowFromPassage,
} from '../src';

describe('song passages', () => {
  it('round-trips between database rows and references', () => {
    const whole = {
      book_code: 'PSA',
      start_chapter: 23,
      start_verse: null,
      end_chapter: 23,
      end_verse: null,
    };
    const range = {
      book_code: 'ISA',
      start_chapter: 40,
      start_verse: 28,
      end_chapter: 40,
      end_verse: 31,
    };
    expect(formatReference(passageFromRow(whole))).toBe('Psalm 23');
    expect(formatReference(passageFromRow(range))).toBe('Isaiah 40:28–31');
    expect(rowFromPassage(passageFromRow(range))).toEqual(range);
    expect(rowFromPassage(passageFromRow(whole))).toEqual(whole);
  });

  it('finds the chapters a passage touches', () => {
    const ref = passageFromRow({
      book_code: 'PSA',
      start_chapter: 42,
      start_verse: null,
      end_chapter: 43,
      end_verse: null,
    });
    expect(passageTouchesChapter(ref, 'PSA', 43)).toBe(true);
    expect(passageTouchesChapter(ref, 'PSA', 44)).toBe(false);
    expect(passageTouchesChapter(ref, 'ISA', 42)).toBe(false);
  });

  it('checks the admin form', () => {
    expect(passageFromForm({ book: 'PSA', chapter: 23 })).toEqual({
      ok: true,
      reference: { book: 'PSA', startChapter: 23, endChapter: 23 },
    });
    expect(passageFromForm({ book: 'PSA', chapter: 46, fromVerse: 10 })).toMatchObject({
      ok: true,
      reference: { startVerse: 10, endVerse: 10 },
    });
    expect(passageFromForm({ book: 'XXX', chapter: 1 })).toEqual({ ok: false, error: 'book' });
    expect(passageFromForm({ book: 'PSA', chapter: 151 })).toEqual({ ok: false, error: 'chapter' });
    expect(passageFromForm({ book: 'PSA', chapter: 46, fromVerse: 10, toVerse: 2 })).toEqual({
      ok: false,
      error: 'verses',
    });
    expect(passageFromForm({ book: 'PSA', chapter: 46, toVerse: 2 })).toEqual({
      ok: false,
      error: 'verses',
    });
  });
});

describe('songsForChapter', () => {
  const ps23 = { book: 'PSA', startChapter: 23, endChapter: 23 };
  const jhn10 = { book: 'JHN', startChapter: 10, startVerse: 11, endChapter: 10, endVerse: 18 };
  const tracks = [
    { id: 'a', passage: ps23 },
    { id: 'b', passage: ps23, passages: [ps23, jhn10] },
    { id: 'c', passage: { book: 'PSA', startChapter: 120, endChapter: 134 } },
  ];

  it('finds songs in any book, through any of their passages', () => {
    expect(songsForChapter(tracks, 'PSA', 23).map((t) => t.id)).toEqual(['a', 'b']);
    expect(songsForChapter(tracks, 'JHN', 10).map((t) => t.id)).toEqual(['b']);
    expect(songsForChapter(tracks, 'PSA', 130).map((t) => t.id)).toEqual(['c']);
    expect(songsForChapter(tracks, 'JHN', 11)).toEqual([]);
  });

  it('a song with one passage has just that one', () => {
    expect(trackPassages(tracks[0]!)).toEqual([ps23]);
  });
});
