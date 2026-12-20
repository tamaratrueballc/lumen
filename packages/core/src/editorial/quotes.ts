import type { BundledBook } from '../bible/bundle-format';
import { parseReference } from '../bible/reference';
import type { EditorialBlock } from './format';

/** Finds a bundled book of a translation ("BSB", "PSA"), or null when the app does not have it. */
export type BookLookup = (translation: string, book: string) => BundledBook | null;

export type QuoteProblem =
  | { code: 'quoteBadReference'; cite: string }
  | { code: 'quoteUnknownTranslation'; cite: string; translation: string }
  | { code: 'quoteNoText'; cite: string }
  | { code: 'quoteMismatch'; cite: string; expected: string };

/** The translations a quotation may be checked against. */
export function citedBooks(
  blocks: readonly EditorialBlock[],
): { translation: string; book: string }[] {
  const out = new Map<string, { translation: string; book: string }>();
  for (const b of blocks) {
    if (b.type !== 'quote' || !b.cite) continue;
    const m = /^(.+),\s*([A-Z]{2,5})$/.exec(b.cite);
    const r = m ? parseReference(m[1]!) : null;
    if (m && r?.ok)
      out.set(`${m[2]}/${r.reference.book}`, { translation: m[2]!, book: r.reference.book });
  }
  return [...out.values()];
}

/**
 * A quotation cited as "<reference>, <translation>" (e.g. "John 3:16, BSB") must match the
 * text shipped in the app word for word. It may be part of the passage, never a rewording.
 * Quotations from other works (no translation code) are not compared.
 */
export function checkQuotations(
  blocks: readonly EditorialBlock[],
  lookup: BookLookup,
): QuoteProblem[] {
  const problems: QuoteProblem[] = [];
  for (const block of blocks) {
    if (block.type !== 'quote' || !block.cite) continue;
    const m = /^(.+),\s*([A-Z]{2,5})$/.exec(block.cite);
    if (!m) continue;
    const [, refText, translation] = m as unknown as [string, string, string];
    const ref = parseReference(refText);
    if (!ref.ok) {
      problems.push({ code: 'quoteBadReference', cite: block.cite });
      continue;
    }
    const r = ref.reference;
    const source = lookup(translation, r.book);
    if (!source) {
      problems.push({ code: 'quoteUnknownTranslation', cite: block.cite, translation });
      continue;
    }
    const words: string[] = [];
    for (const ch of source.chapters) {
      if (ch.n < r.startChapter || ch.n > r.endChapter) continue;
      for (const v of ch.v) {
        const last = v.e ?? v.n;
        if (ch.n === r.startChapter && r.startVerse !== undefined && last < r.startVerse) continue;
        if (ch.n === r.endChapter && r.endVerse !== undefined && v.n > r.endVerse) continue;
        words.push(v.t);
      }
    }
    const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
    const passage = squash(words.join(' '));
    const quoted = squash(block.runs.map((x) => x.t).join(''));
    if (!passage) problems.push({ code: 'quoteNoText', cite: block.cite });
    else if (!passage.includes(quoted))
      problems.push({ code: 'quoteMismatch', cite: block.cite, expected: passage });
  }
  return problems;
}

/** The problem as an English sentence (content tools). */
export function quoteProblemText(p: QuoteProblem): string {
  switch (p.code) {
    case 'quoteBadReference':
      return `quotation cites "${p.cite}", which is not a valid reference`;
    case 'quoteUnknownTranslation':
      return `quotation cites ${p.translation}, which is not in the app`;
    case 'quoteNoText':
      return `quotation cites ${p.cite}, which has no text in the app`;
    case 'quoteMismatch':
      return `quotation does not match ${p.cite} word for word`;
  }
}
