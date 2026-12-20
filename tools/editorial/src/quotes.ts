import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  checkQuotations,
  quoteProblemText,
  type BundledBook,
  type EditorialBlock,
} from '@lumen/core';

/** Quotations checked word for word against the Bible text shipped in the app (core rules). */
export function checkQuotes(blocks: readonly EditorialBlock[], bibleDir: string): string[] {
  const cache = new Map<string, BundledBook | null>();
  return checkQuotations(blocks, (translation, code) => {
    const key = `${translation}/${code}`;
    if (!cache.has(key)) {
      const path = join(bibleDir, translation.toLowerCase(), `${code}.json`);
      cache.set(
        key,
        existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as BundledBook) : null,
      );
    }
    return cache.get(key)!;
  }).map(quoteProblemText);
}
