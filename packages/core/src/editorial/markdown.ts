import { z } from 'zod';
import { parseReference, resolveBook, type BibleReference } from '../bible/reference';
import {
  EDITORIAL_KINDS,
  EDITORIAL_STATUSES,
  EDITORIAL_THEMES,
  type EditorialBlock,
  type EditorialItem,
  type EditorialStatus,
  type InlineRun,
} from './format';

/**
 * Reads one content file: a small front matter block and a body in a deliberately small
 * Markdown subset (paragraphs, `##` headings, `>` quotations, `-` lists, `**bold**`,
 * `*italic*`). Anything outside the subset is reported, never guessed at, so what readers
 * see is exactly what the author wrote.
 */

export type ParsedFile =
  { ok: true; item: EditorialItem; status: EditorialStatus } | { ok: false; errors: string[] };

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isoDate = z
  .string()
  .regex(DATE_PATTERN, 'must be a date written YYYY-MM-DD')
  .refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)), 'is not a real date');

const metaSchema = z
  .object({
    kind: z.enum(EDITORIAL_KINDS),
    title: z.string().min(3).max(120),
    summary: z.string().min(10).max(300),
    passage: z.string().optional(),
    book: z.string().optional(),
    author: z.string().min(2),
    reviewer: z.string().optional(),
    reviewed_at: isoDate.optional(),
    review: z.enum(['approved', 'edited']).default('approved'),
    status: z.enum(EDITORIAL_STATUSES),
    themes: z.array(z.enum(EDITORIAL_THEMES)).default([]),
    sources: z.array(z.string().min(3)).default([]),
    date: isoDate.optional(),
    demo: z.literal('true').optional(),
    drafted_with: z.enum(['person', 'ai']).default('person'),
  })
  .strict();

type Meta = z.infer<typeof metaSchema>;

/** Splits `---` front matter from the body. Supports `key: value`, `key: [a, b]` and `- item` lists. */
export function parseFrontMatter(
  source: string,
):
  | { ok: true; meta: Record<string, string | string[]>; body: string; bodyLine: number }
  | { ok: false; error: string } {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  if (lines[0]?.trim() !== '---')
    return { ok: false, error: 'line 1: the file must start with ---' };
  const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
  if (end < 0) return { ok: false, error: 'the front matter is not closed with ---' };

  const meta: Record<string, string | string[]> = {};
  let listKey: string | null = null;
  for (let i = 1; i < end; i++) {
    const raw = lines[i]!;
    if (raw.trim() === '' || raw.trim().startsWith('#')) continue;
    const item = /^\s+-\s+(.*)$/.exec(raw);
    if (item) {
      if (!listKey) return { ok: false, error: `line ${i + 1}: a list item needs a key above it` };
      (meta[listKey] as string[]).push(unquote(item[1]!));
      continue;
    }
    const pair = /^([a-z_]+):\s*(.*)$/.exec(raw);
    if (!pair) return { ok: false, error: `line ${i + 1}: expected "key: value"` };
    const [, key, value] = pair as unknown as [string, string, string];
    if (key in meta) return { ok: false, error: `line ${i + 1}: "${key}" is written twice` };
    listKey = null;
    if (value === '') {
      meta[key] = [];
      listKey = key;
    } else if (value.startsWith('[') && value.endsWith(']')) {
      meta[key] = value
        .slice(1, -1)
        .split(',')
        .map((v) => unquote(v.trim()))
        .filter(Boolean);
    } else {
      meta[key] = unquote(value.trim());
    }
  }
  return { ok: true, meta, body: lines.slice(end + 1).join('\n'), bodyLine: end + 2 };
}

function unquote(value: string): string {
  const m = /^"(.*)"$/.exec(value) ?? /^'(.*)'$/.exec(value);
  return m ? m[1]! : value;
}

/** `**bold**`, `*italic*` and `_italic_`; everything else is kept as written. */
export function parseInline(text: string): { runs: InlineRun[]; error?: string } {
  if (/<\/?[a-z][^>]*>/i.test(text)) return { runs: [], error: 'HTML is not allowed' };
  if (/\]\(/.test(text)) return { runs: [], error: 'links are not supported' };
  const runs: InlineRun[] = [];
  const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*|_([^_]+)_/g;
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    if (m.index > last) runs.push({ t: text.slice(last, m.index) });
    if (m[1] !== undefined) runs.push({ t: m[1], b: 1 });
    else runs.push({ t: (m[2] ?? m[3])!, i: 1 });
    last = m.index + m[0].length;
  }
  if (last < text.length) runs.push({ t: text.slice(last) });
  if (
    /(^|[^\\])\*/.test(
      runs
        .filter((r) => !r.b && !r.i)
        .map((r) => r.t)
        .join(''),
    )
  )
    return { runs: [], error: 'an asterisk is not closed (use **bold** or *italic*)' };
  return { runs };
}

/** Body → blocks. Returns errors with the line number in the file. */
export function parseBody(
  body: string,
  firstLine = 1,
): { blocks: EditorialBlock[]; errors: string[] } {
  const blocks: EditorialBlock[] = [];
  const errors: string[] = [];
  const lines = body.split('\n');
  let i = 0;
  const at = (n: number) => `line ${firstLine + n}`;
  const inline = (text: string, n: number) => {
    const r = parseInline(text);
    if (r.error) errors.push(`${at(n)}: ${r.error}`);
    return r.runs;
  };

  while (i < lines.length) {
    const line = lines[i]!;
    const trimmed = line.trim();
    if (trimmed === '') {
      i++;
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      if (heading[1] !== '##')
        errors.push(`${at(i)}: use "## " for headings (the title goes in the front matter)`);
      blocks.push({ type: 'heading', text: heading[2]!.trim() });
      i++;
      continue;
    }
    if (trimmed.startsWith('>')) {
      const start = i;
      const text: string[] = [];
      let cite: string | undefined;
      while (i < lines.length && lines[i]!.trim().startsWith('>')) {
        const content = lines[i]!.trim().replace(/^>\s?/, '');
        const citeMatch = /^(?:—|--)\s*(.+)$/.exec(content);
        if (citeMatch) cite = citeMatch[1]!.trim();
        else if (content) text.push(content);
        i++;
      }
      if (!text.length) errors.push(`${at(start)}: the quotation is empty`);
      blocks.push({
        type: 'quote',
        runs: inline(text.join(' '), start),
        ...(cite ? { cite } : {}),
      });
      continue;
    }
    if (/^[-*]\s+/.test(trimmed)) {
      const items: InlineRun[][] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i]!.trim())) {
        items.push(inline(lines[i]!.trim().replace(/^[-*]\s+/, ''), i));
        i++;
      }
      blocks.push({ type: 'list', items });
      continue;
    }
    const start = i;
    const text: string[] = [];
    while (i < lines.length) {
      const l = lines[i]!.trim();
      if (l === '' || /^(#{1,6}\s|>|[-*]\s)/.test(l)) break;
      text.push(l);
      i++;
    }
    blocks.push({ type: 'paragraph', runs: inline(text.join(' '), start) });
  }
  if (!blocks.some((b) => b.type === 'paragraph')) errors.push('the text has no paragraphs');
  return { blocks, errors };
}

function wholeBook(name: string): BibleReference | string {
  const r = resolveBook(name);
  if (!r.ok) return `book "${name}" is not a known book`;
  return { book: r.book.code, startChapter: 1, endChapter: r.book.chapters };
}

/** Parses and checks one file. `id` comes from the file name. */
export function parseEditorialFile(id: string, source: string): ParsedFile {
  const errors: string[] = [];
  if (!ID_PATTERN.test(id))
    errors.push(`file name "${id}" must use lowercase letters, digits and hyphens only`);
  const fm = parseFrontMatter(source);
  if (!fm.ok) return { ok: false, errors: [...errors, fm.error] };

  const flat = Object.fromEntries(
    Object.entries(fm.meta).map(([k, v]) =>
      ['themes', 'sources'].includes(k) ? [k, Array.isArray(v) ? v : [v]] : [k, v],
    ),
  );
  const checked = metaSchema.safeParse(flat);
  if (!checked.success) {
    for (const issue of checked.error.issues)
      errors.push(`${issue.path.join('.') || 'front matter'}: ${issue.message}`);
    return { ok: false, errors };
  }
  const meta: Meta = checked.data;

  let passage: BibleReference | undefined;
  if (meta.kind === 'introduction') {
    if (meta.passage) errors.push('an introduction names its book with "book:", not "passage:"');
    if (!meta.book) errors.push('book: is required for an introduction');
    else {
      const r = wholeBook(meta.book);
      if (typeof r === 'string') errors.push(r);
      else passage = r;
    }
  } else {
    if (meta.book) errors.push('"book:" is only for introductions; use "passage:"');
    if (!meta.passage) errors.push('passage: is required');
    else {
      const r = parseReference(meta.passage);
      if (r.ok) passage = r.reference;
      else errors.push(`passage "${meta.passage}" is not a valid reference (${r.error})`);
    }
  }

  if (meta.date && meta.kind !== 'devotional') errors.push('date: is only for devotionals');
  if (meta.kind !== 'devotional' && meta.sources.length === 0)
    errors.push('sources: list at least one work consulted');
  if (meta.drafted_with === 'ai' && !meta.reviewer)
    errors.push('reviewer: an AI-assisted draft must name the person who will review it');
  if (meta.status === 'published') {
    if (!meta.reviewer) errors.push('reviewer: is required to publish');
    if (!meta.reviewed_at) errors.push('reviewed_at: is required to publish');
    if (meta.reviewer && meta.reviewer.trim() === meta.author.trim())
      errors.push('reviewer: must be a different person from the author');
  }

  const body = parseBody(fm.body, fm.bodyLine);
  errors.push(...body.errors);
  if (errors.length || !passage) return { ok: false, errors };

  return {
    ok: true,
    status: meta.status,
    item: {
      id,
      kind: meta.kind,
      title: meta.title,
      summary: meta.summary,
      passage,
      author: meta.author,
      reviewer: meta.reviewer ?? '',
      reviewedAt: meta.reviewed_at ?? '',
      review: meta.review,
      sources: meta.sources,
      themes: meta.themes,
      ...(meta.date ? { date: meta.date } : {}),
      ...(meta.demo ? { demo: true as const } : {}),
      ...(meta.drafted_with === 'ai' ? { aiDrafted: true as const } : {}),
      ...(meta.status === 'in_review' ? { pending: true as const } : {}),
      blocks: body.blocks,
    },
  };
}
