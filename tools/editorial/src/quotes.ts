import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseReference, type BundledBook, type EditorialBlock } from '@lumen/core';

/**
 * A quotation cited as "<reference>, <translation>" (e.g. "John 3:16, BSB") must match the
 * text shipped in the app word for word. It may be part of the passage, never a rewording.
 */
export function checkQuotes(blocks: readonly EditorialBlock[], bibleDir: string): string[] {
  const errors: string[] = [];
  const cache = new Map<string, BundledBook | null>();
  const book = (code: string, translation: string) => {
    const key = `${translation}/${code}`;
    if (!cache.has(key)) {
      const path = join(bibleDir, translation.toLowerCase(), `${code}.json`);
      cache.set(
        key,
        existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as BundledBook) : null,
      );
    }
    return cache.get(key)!;
  };

  for (const block of blocks) {
    if (block.type !== 'quote' || !block.cite) continue;
    const m = /^(.+),\s*([A-Z]{2,5})$/.exec(block.cite);
    if (!m) continue; // a quotation from another work: nothing to compare with
    const [, refText, translation] = m as unknown as [string, string, string];
    const ref = parseReference(refText);
    if (!ref.ok) {
      errors.push(`quotation cites "${refText}", which is not a valid reference`);
      continue;
    }
    const r = ref.reference;
    const source = book(r.book, translation);
    if (!source) {
      errors.push(`quotation cites ${translation}, which is not in the app`);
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
    if (!passage) errors.push(`quotation cites ${block.cite}, which has no text in the app`);
    else if (!passage.includes(quoted))
      errors.push(`quotation does not match ${block.cite} word for word`);
  }
  return errors;
}
