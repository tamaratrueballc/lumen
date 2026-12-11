import { getBook } from '@lumen/core';
import type { ParsedBook } from './usfm';

export interface ValidationIssue {
  level: 'error' | 'warning';
  message: string;
}

/**
 * Checks that the parsed text is structurally sound. Errors abort the import.
 * Nothing here ever changes text: it only refuses to import suspicious data.
 */
export function validateBook(
  book: ParsedBook,
  range?: { first: number; last: number },
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const info = getBook(book.code);
  if (!info)
    issues.push({ level: 'error', message: `${book.code}: not in the canonical catalogue` });
  if (book.chapters.length === 0)
    issues.push({ level: 'error', message: `${book.code}: no chapters` });
  const first = range?.first ?? 1;
  const expected = range ? range.last - range.first + 1 : info?.chapters;
  if (expected !== undefined && book.chapters.length !== expected) {
    issues.push({
      level: 'error',
      message: `${book.code}: ${book.chapters.length} chapters, expected ${expected}`,
    });
  }
  if (info && range && range.last > info.chapters) {
    issues.push({
      level: 'error',
      message: `${book.code}: chapter ${range.last} beyond catalogue`,
    });
  }
  book.chapters.forEach((chapter, index) => {
    const at = `${book.code} ${chapter.chapter}`;
    if (chapter.chapter !== first + index)
      issues.push({ level: 'error', message: `${at}: chapters out of order` });
    if (chapter.verses.length === 0) issues.push({ level: 'error', message: `${at}: no verses` });
    let previous = 0;
    for (const v of chapter.verses) {
      if (v.verse <= previous)
        issues.push({ level: 'error', message: `${at}:${v.verse}: verse numbers not increasing` });
      if (v.verse > previous + 1) {
        issues.push({
          level: 'warning',
          message: `${at}: verses ${previous + 1}–${v.verse - 1} not present in source`,
        });
      }
      previous = v.verseEnd ?? v.verse;
      if (/\\|\|strong=|\s{2,}/.test(v.text))
        issues.push({ level: 'error', message: `${at}:${v.verse}: leftover markup in text` });
      if (v.text !== v.text.trim())
        issues.push({ level: 'error', message: `${at}:${v.verse}: untrimmed text` });
      for (const span of v.spans) {
        if (span.start < 0 || span.end > v.text.length || span.end <= span.start) {
          issues.push({ level: 'error', message: `${at}:${v.verse}: invalid ${span.style} span` });
        }
      }
    }
  });
  return issues;
}
