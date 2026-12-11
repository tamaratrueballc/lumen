import { getBook } from './books';
import type { BibleReference } from './reference';

export type Canon = 'protestant' | 'ecumenical';

export type BookAvailability =
  | { available: true }
  | {
      available: false;
      /** Why the reader must show a notice instead of text. */
      reason: 'not_in_translation' | 'unknown_book';
      /** Translations (from the list given) that do contain the book. */
      alternatives: string[];
    };

/**
 * Different translations ship different canons (WEB includes deuterocanonical
 * books that BSB and KJV-as-configured do not). Given the books a translation
 * really contains, tells the UI whether it can show a reference or must explain why not.
 */
export function checkBookAvailability(
  ref: Pick<BibleReference, 'book'>,
  activeTranslationBooks: ReadonlySet<string>,
  otherTranslations: ReadonlyMap<string, ReadonlySet<string>> = new Map(),
): BookAvailability {
  if (!getBook(ref.book)) return { available: false, reason: 'unknown_book', alternatives: [] };
  if (activeTranslationBooks.has(ref.book)) return { available: true };
  const alternatives = [...otherTranslations]
    .filter(([, books]) => books.has(ref.book))
    .map(([code]) => code);
  return { available: false, reason: 'not_in_translation', alternatives };
}
