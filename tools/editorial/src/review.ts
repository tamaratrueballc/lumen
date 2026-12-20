import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatReference, parseDailyVerses, type BundledBook } from '@lumen/core';
import { reviewHash, statusOf } from '../review-sync.mjs';

/** What the admin panel shows on its review desk (D-39), one entry per file waiting for review. */
export type ReviewKind = 'explanation' | 'introduction' | 'devotional' | 'journey' | 'verses';

export interface ReviewItem {
  /** Path under content/, e.g. "journeys/psalms/psalm-023.md". */
  path: string;
  kind: ReviewKind;
  title: string;
  /** Passage, summary or day: a line under the title. */
  subtitle: string;
  /** What to read, as Markdown. */
  body: string;
  author: string;
  aiDrafted: boolean;
  hash: string;
}

export interface ReviewBundle {
  formatVersion: 1;
  items: ReviewItem[];
}

const FOLDERS: [string, ReviewKind][] = [
  ['explanations', 'explanation'],
  ['introductions', 'introduction'],
  ['devotionals', 'devotional'],
  ['journeys/psalms', 'journey'],
  ['verses', 'verses'],
];

function frontMatter(text: string): { meta: Record<string, string>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { meta: {}, body: text };
  const meta: Record<string, string> = {};
  for (const line of m[1]!.split(/\r?\n/)) {
    const kv = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (kv) meta[kv[1]!] = kv[2]!.replace(/^["']|["']$/g, '');
  }
  return { meta, body: text.slice(m[0].length).trim() };
}

/** The verse list with each verse's BSB words beside its reference, to read it as a whole. */
function versesBody(source: string, bibleDir: string): string {
  const r = parseDailyVerses(source);
  if (!r.ok) return r.errors.map((e) => `- ${e}`).join('\n');
  const books = new Map<string, BundledBook | null>();
  const lines = r.references.map((ref, i) => {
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
    return `${i + 1}. **${formatReference(ref)}** — ${words.join(' ')}`;
  });
  return lines.join('\n');
}

export function collectReviewItems(contentDir: string, bibleDir: string): ReviewItem[] {
  const items: ReviewItem[] = [];
  for (const [folder, kind] of FOLDERS) {
    const dir = join(contentDir, folder);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)
      .filter((n) => n.endsWith('.md'))
      .sort()) {
      const text = readFileSync(join(dir, name), 'utf8');
      if (statusOf(text) !== 'in_review') continue;
      const { meta, body } = frontMatter(text);
      const day = Number(meta.day);
      items.push({
        path: `${folder}/${name}`,
        kind,
        title:
          kind === 'journey'
            ? `${day}. ${meta.title ?? ''}`
            : kind === 'verses'
              ? 'Verse of the day'
              : (meta.title ?? name),
        subtitle:
          kind === 'journey'
            ? `Psalm ${day}`
            : kind === 'verses'
              ? '366'
              : [meta.passage, meta.summary].filter(Boolean).join(' · '),
        body:
          kind === 'verses'
            ? versesBody(text, bibleDir)
            : kind === 'journey' && meta.prompt
              ? `${body}\n\n> ${meta.prompt}`
              : body,
        author: meta.author ?? '',
        aiDrafted: meta.drafted_with === 'ai',
        hash: reviewHash(text),
      });
    }
  }
  return items;
}
