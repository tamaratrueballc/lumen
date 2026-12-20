import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  formatReference,
  parseDailyVerses,
  type BundledBook,
  type EditorialBlock,
  type EditorialStatus,
} from '@lumen/core';
import { DAILY_VERSES_PATH } from './verses';
import type { FileResult } from './collect';

/**
 * What the admin panel's calendar shows (D-40): every devotional and the 366 verses of the
 * day, so the owner can see at a glance which text each day will get. Built from content/ by
 * `pnpm content:build`; the panel works out each day with the same rules as the app.
 */
export interface CalendarDevotional {
  id: string;
  title: string;
  passage: string;
  /** The day it is meant for (YYYY-MM-DD); without one it takes its turn in the rotation. */
  date?: string;
  status: EditorialStatus;
  /** The text as plain paragraphs, to read it in the panel. */
  paragraphs: string[];
}

export interface CalendarVerse {
  reference: string;
  /** The words in the BSB, the app’s default translation. */
  text: string;
}

export interface CalendarBundle {
  formatVersion: 1;
  devotionals: CalendarDevotional[];
  verses: { status: EditorialStatus; list: CalendarVerse[] } | null;
}

const plain = (runs: { t: string }[]) => runs.map((r) => r.t).join('');

function paragraphs(blocks: EditorialBlock[]): string[] {
  return blocks.flatMap((b) => {
    if (b.type === 'heading') return [b.text];
    if (b.type === 'quote') return [`“${plain(b.runs)}”${b.cite ? ` — ${b.cite}` : ''}`];
    if (b.type === 'list') return b.items.map((i) => `• ${plain(i)}`);
    return [plain(b.runs)];
  });
}

function versesWithText(contentDir: string, bibleDir: string): CalendarBundle['verses'] {
  const file = join(contentDir, ...DAILY_VERSES_PATH);
  if (!existsSync(file)) return null;
  const r = parseDailyVerses(readFileSync(file, 'utf8'));
  if (!r.ok) return null;
  const books = new Map<string, BundledBook | null>();
  const list = r.references.map((ref) => {
    if (!books.has(ref.book)) {
      const p = join(bibleDir, 'bsb', `${ref.book}.json`);
      books.set(
        ref.book,
        existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as BundledBook) : null,
      );
    }
    const chapter = books.get(ref.book)?.chapters.find((c) => c.n === ref.startChapter);
    const words: string[] = [];
    for (let v = ref.startVerse!; v <= (ref.endVerse ?? ref.startVerse!); v++) {
      const t = chapter?.v.find((x) => v >= x.n && v <= (x.e ?? x.n))?.t;
      if (t && words[words.length - 1] !== t) words.push(t);
    }
    return { reference: formatReference(ref), text: words.join(' ') };
  });
  return { status: r.status, list };
}

export function buildCalendar(
  results: readonly FileResult[],
  contentDir: string,
  bibleDir: string,
): CalendarBundle {
  const devotionals = results
    .filter((r) => r.item?.kind === 'devotional' && r.status && !r.item.demo)
    .map((r) => {
      const item = r.item!;
      return {
        id: item.id,
        title: item.title,
        passage: formatReference(item.passage),
        ...(item.date ? { date: item.date } : {}),
        status: r.status!,
        paragraphs: paragraphs(item.blocks),
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  return { formatVersion: 1, devotionals, verses: versesWithText(contentDir, bibleDir) };
}
