import type { BibleReference } from '../bible/reference';
import { getBook } from '../bible/books';

/** A song's passage as stored in content.song_passages. */
export interface SongPassageRow {
  book_code: string;
  start_chapter: number;
  start_verse: number | null;
  end_chapter: number;
  end_verse: number | null;
}

export function passageFromRow(row: SongPassageRow): BibleReference {
  return {
    book: row.book_code,
    startChapter: row.start_chapter,
    endChapter: row.end_chapter,
    ...(row.start_verse !== null && row.end_verse !== null
      ? { startVerse: row.start_verse, endVerse: row.end_verse }
      : {}),
  };
}

export function rowFromPassage(ref: BibleReference): SongPassageRow {
  const verses = ref.startVerse !== undefined && ref.endVerse !== undefined;
  return {
    book_code: ref.book,
    start_chapter: ref.startChapter,
    start_verse: verses ? ref.startVerse! : null,
    end_chapter: ref.endChapter,
    end_verse: verses ? ref.endVerse! : null,
  };
}

/** Does this passage include any of the chapter? */
export function passageTouchesChapter(ref: BibleReference, book: string, chapter: number): boolean {
  return ref.book === book && ref.startChapter <= chapter && ref.endChapter >= chapter;
}

export type PassageFormError = 'book' | 'chapter' | 'verses';

/**
 * The admin panel's passage form: a book, a chapter, and optionally a verse range in that
 * chapter. Returns the reference, or which field is wrong.
 */
export function passageFromForm(form: {
  book: string;
  chapter: number;
  fromVerse?: number | null;
  toVerse?: number | null;
}): { ok: true; reference: BibleReference } | { ok: false; error: PassageFormError } {
  const book = getBook(form.book);
  if (!book) return { ok: false, error: 'book' };
  if (!Number.isInteger(form.chapter) || form.chapter < 1 || form.chapter > book.chapters)
    return { ok: false, error: 'chapter' };
  const from = form.fromVerse ?? null;
  const to = form.toVerse ?? from;
  if (from === null) {
    if (form.toVerse != null) return { ok: false, error: 'verses' };
    return {
      ok: true,
      reference: { book: book.code, startChapter: form.chapter, endChapter: form.chapter },
    };
  }
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to! < from || to! > 200)
    return { ok: false, error: 'verses' };
  return {
    ok: true,
    reference: {
      book: book.code,
      startChapter: form.chapter,
      startVerse: from,
      endChapter: form.chapter,
      endVerse: to!,
    },
  };
}

/** A song's passages: all of them, or the one it has. */
export function trackPassages(track: { passage: BibleReference; passages?: BibleReference[] }) {
  return track.passages?.length ? track.passages : [track.passage];
}

/** Songs that sing any part of this chapter, in the order given. */
export function songsForChapter<T extends { passage: BibleReference; passages?: BibleReference[] }>(
  tracks: readonly T[],
  book: string,
  chapter: number,
): T[] {
  return tracks.filter((t) =>
    trackPassages(t).some((p) => passageTouchesChapter(p, book, chapter)),
  );
}
