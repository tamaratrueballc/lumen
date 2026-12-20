import {
  builtInDailyApplies,
  dailyVerseFor,
  formatReference,
  type BibleReference,
  type DailyVerseBundle,
} from '@lumen/core';
import bundle from '../../../assets/content/daily-verses.json';
import { SAMPLE_VERSE } from '../bible/sample-verse';
import { useReaderTranslation, verseText } from '../bible/text';
import { dailyVerseRef, useDailyTextsStore } from '../daily/daily-texts';

/** The verse-of-the-day list, built from `content/verses/` by `pnpm content:build` (D-36). */
export const DAILY_VERSES = bundle as unknown as DailyVerseBundle;

export interface DailyVerse {
  book: string;
  chapter: number;
  verse: number;
  reference: string;
  /** The words exactly as the translation has them; verses of a range joined by a space. */
  text: string;
  translation: string;
  /** The list is not published yet (preview builds only). */
  pending: boolean;
}

/**
 * Today's verse, in the reader's translation: the one uploaded for the date (D-41) if there
 * is one, otherwise the list's (only up to BUILT_IN_DAILY_UNTIL, D-42). Falls back to
 * Psalm 119:105 (BSB).
 */
export function dailyVerse(
  list: DailyVerseBundle,
  code: string,
  date: Date,
  read: typeof verseText = verseText,
  uploaded: BibleReference | null = null,
): DailyVerse {
  const ref = uploaded ?? (builtInDailyApplies(date) ? dailyVerseFor(list, date) : null);
  if (ref?.startVerse) {
    const parts: string[] = [];
    for (let v = ref.startVerse; v <= (ref.endVerse ?? ref.startVerse); v++) {
      const t = read(code, ref.book, ref.startChapter, v);
      if (t && parts[parts.length - 1] !== t) parts.push(t);
    }
    if (parts.length)
      return {
        book: ref.book,
        chapter: ref.startChapter,
        verse: ref.startVerse,
        reference: formatReference(ref),
        text: parts.join(' '),
        translation: code,
        pending: uploaded ? false : list.includesPending,
      };
  }
  return {
    book: SAMPLE_VERSE.book,
    chapter: SAMPLE_VERSE.chapter,
    verse: SAMPLE_VERSE.verse,
    reference: formatReference({
      book: SAMPLE_VERSE.book,
      startChapter: SAMPLE_VERSE.chapter,
      startVerse: SAMPLE_VERSE.verse,
      endChapter: SAMPLE_VERSE.chapter,
      endVerse: SAMPLE_VERSE.verse,
    }),
    text: SAMPLE_VERSE.text,
    translation: SAMPLE_VERSE.translation,
    pending: false,
  };
}

export function useDailyVerse(date: Date): DailyVerse {
  const { code } = useReaderTranslation();
  const rows = useDailyTextsStore((s) => s.rows);
  return dailyVerse(DAILY_VERSES, code, date, verseText, dailyVerseRef(rows, date));
}
