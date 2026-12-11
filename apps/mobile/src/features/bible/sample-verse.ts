import { formatReference } from '@lumen/core';

/**
 * Static verse shown on Today until daily content exists (Phase 3).
 * Copied verbatim from the BSB source (engbsb_usfm, Psalm 119:105); the importer tests
 * check this exact string against the source.
 */
export const SAMPLE_VERSE = {
  translation: 'BSB',
  book: 'PSA',
  chapter: 119,
  verse: 105,
  text: 'Your word is a lamp to my feet and a light to my path.',
} as const;

export const SAMPLE_VERSE_REFERENCE = formatReference({
  book: SAMPLE_VERSE.book,
  startChapter: SAMPLE_VERSE.chapter,
  startVerse: SAMPLE_VERSE.verse,
  endChapter: SAMPLE_VERSE.chapter,
  endVerse: SAMPLE_VERSE.verse,
});
