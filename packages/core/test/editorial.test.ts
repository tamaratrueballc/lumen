import { describe, expect, it } from 'vitest';
import {
  devotionalForDate,
  explanationsForChapter,
  explanationsForVerse,
  introductionFor,
  itemsForTheme,
  parseBody,
  parseEditorialFile,
  parseFrontMatter,
  parseInline,
  type EditorialItem,
} from '../src';

const file = (meta: string, body = 'A paragraph.') => `---\n${meta}\n---\n\n${body}\n`;

const PUBLISHED = `kind: explanation
title: Loved by God
summary: What these verses say about God's love for the world.
passage: John 3:16-21
author: Ana Author
reviewer: Rui Reviewer
reviewed_at: 2026-12-01
status: published
themes: [trust, peace]
sources:
  - A commentary, page 12
  - "A dictionary: entry 'love'"`;

describe('front matter', () => {
  it('reads values, inline lists and indented lists', () => {
    const r = parseFrontMatter(file(PUBLISHED));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.meta.themes).toEqual(['trust', 'peace']);
    expect(r.meta.sources).toEqual(['A commentary, page 12', "A dictionary: entry 'love'"]);
    expect(r.meta.passage).toBe('John 3:16-21');
  });

  it('rejects a file without front matter, or a key written twice', () => {
    expect(parseFrontMatter('Hello').ok).toBe(false);
    expect(parseFrontMatter('---\ntitle: a\ntitle: b\n---\n').ok).toBe(false);
  });
});

describe('inline text', () => {
  it('keeps the words and marks bold and italic', () => {
    expect(parseInline('Grace is **free** and *undeserved*.').runs).toEqual([
      { t: 'Grace is ' },
      { t: 'free', b: 1 },
      { t: ' and ' },
      { t: 'undeserved', i: 1 },
      { t: '.' },
    ]);
  });

  it('refuses HTML, links and unclosed asterisks', () => {
    expect(parseInline('<b>x</b>').error).toBeDefined();
    expect(parseInline('[site](https://example.com)').error).toBeDefined();
    expect(parseInline('a *b').error).toBeDefined();
  });
});

describe('body', () => {
  it('builds headings, quotations with a citation, lists and paragraphs', () => {
    const { blocks, errors } = parseBody(
      [
        '## Context',
        '',
        'First line',
        'continues here.',
        '',
        '> For God so loved the world',
        '> — John 3:16, BSB',
        '',
        '- one',
        '- **two**',
      ].join('\n'),
    );
    expect(errors).toEqual([]);
    expect(blocks).toEqual([
      { type: 'heading', text: 'Context' },
      { type: 'paragraph', runs: [{ t: 'First line continues here.' }] },
      { type: 'quote', runs: [{ t: 'For God so loved the world' }], cite: 'John 3:16, BSB' },
      { type: 'list', items: [[{ t: 'one' }], [{ t: 'two', b: 1 }]] },
    ]);
  });

  it('reports the line of a wrong heading level', () => {
    const { errors } = parseBody('Text.\n\n# Big', 5);
    expect(errors).toEqual([expect.stringContaining('line 7')]);
  });
});

describe('a content file', () => {
  it('parses a published explanation', () => {
    const r = parseEditorialFile('john-3-16-21', file(PUBLISHED));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.item.passage).toEqual({
      book: 'JHN',
      startChapter: 3,
      startVerse: 16,
      endChapter: 3,
      endVerse: 21,
    });
    expect(r.item.reviewer).toBe('Rui Reviewer');
    expect(r.item.review).toBe('approved');
    const edited = parseEditorialFile('x', file(PUBLISHED + '\nreview: edited'));
    expect(edited.ok && edited.item.review).toBe('edited');
    expect(parseEditorialFile('x', file(PUBLISHED + '\nreview: maybe')).ok).toBe(false);
    expect(r.status).toBe('published');
  });

  it('publishes without a reviewer (D-40), but a named reviewer must not be the author', () => {
    const noReviewer = PUBLISHED.replace(/reviewer: .*\n/, '').replace(/reviewed_at: .*\n/, '');
    expect(parseEditorialFile('x', file(noReviewer)).ok).toBe(true);
    const self = PUBLISHED.replace('Rui Reviewer', 'Ana Author');
    expect(parseEditorialFile('x', file(self)).ok).toBe(false);
  });

  it('marks AI-assisted drafts and publishes them without a reviewer', () => {
    const ai = PUBLISHED.replace(
      'status: published',
      'status: in_review\ndrafted_with: ai',
    ).replace(/reviewed_at: .*\n/, '');
    const r = parseEditorialFile('x', file(ai));
    expect(r.ok && r.item.aiDrafted && r.item.pending).toBe(true);
    const published = ai
      .replace(/reviewer: .*\n/, '')
      .replace('status: in_review', 'status: published');
    const p = parseEditorialFile('x', file(published));
    expect(p.ok && p.item.aiDrafted && !p.item.pending).toBe(true);
  });

  it('allows a draft without a reviewer', () => {
    const draft = PUBLISHED.replace('status: published', 'status: draft')
      .replace(/reviewer: .*\n/, '')
      .replace(/reviewed_at: .*\n/, '');
    expect(parseEditorialFile('x', file(draft)).ok).toBe(true);
  });

  it('checks the passage, the themes, the sources and unknown keys', () => {
    const bad = (from: string, to: string) =>
      parseEditorialFile('x', file(PUBLISHED.replace(from, to)));
    expect(bad('John 3:16-21', 'John 99').ok).toBe(false);
    expect(bad('[trust, peace]', '[trust, money]').ok).toBe(false);
    expect(bad('status: published', 'status: published\ncolour: red').ok).toBe(false);
    const noSources = PUBLISHED.replace(/sources:\n(.*\n)*.*$/, 'sources: []');
    expect(parseEditorialFile('x', file(noSources)).ok).toBe(false);
  });

  it('reads an introduction by book and a dated devotional', () => {
    const intro = parseEditorialFile(
      'intro-john',
      file(
        PUBLISHED.replace('kind: explanation', 'kind: introduction').replace(
          'passage: John 3:16-21',
          'book: John',
        ),
      ),
    );
    expect(intro.ok && intro.item.passage).toEqual({
      book: 'JHN',
      startChapter: 1,
      endChapter: 21,
    });
    const devo = parseEditorialFile(
      'rest',
      file(PUBLISHED.replace('kind: explanation', 'kind: devotional') + '\ndate: 2026-12-24'),
    );
    expect(devo.ok && devo.item.date).toBe('2026-12-24');
    const datedExplanation = parseEditorialFile('x', file(PUBLISHED + '\ndate: 2026-12-24'));
    expect(datedExplanation.ok).toBe(false);
  });

  it('rejects file names that are not simple ids', () => {
    expect(parseEditorialFile('John 3', file(PUBLISHED)).ok).toBe(false);
  });
});

const item = (over: Partial<EditorialItem>): EditorialItem => ({
  id: 'x',
  kind: 'explanation',
  title: 'T',
  summary: 'S',
  passage: { book: 'JHN', startChapter: 3, startVerse: 16, endChapter: 3, endVerse: 21 },
  author: 'A',
  reviewer: 'R',
  reviewedAt: '2026-12-01',
  review: 'approved',
  sources: [],
  themes: [],
  blocks: [],
  ...over,
});

describe('choosing content', () => {
  const wide = item({
    id: 'wide',
    passage: { book: 'JHN', startChapter: 2, endChapter: 4 },
    themes: ['peace'],
  });
  const narrow = item({ id: 'narrow' });
  const other = item({ id: 'psalm', passage: { book: 'PSA', startChapter: 23, endChapter: 23 } });
  const intro = item({
    id: 'intro',
    kind: 'introduction',
    passage: { book: 'JHN', startChapter: 1, endChapter: 21 },
  });
  const all = [narrow, wide, other, intro];

  it('finds explanations for a chapter and a verse', () => {
    expect(explanationsForChapter(all, 'JHN', 3).map((i) => i.id)).toEqual(['wide', 'narrow']);
    expect(explanationsForChapter(all, 'JHN', 5)).toEqual([]);
    expect(explanationsForVerse(all, 'JHN', 3, 16).map((i) => i.id)).toEqual(['narrow', 'wide']);
    expect(explanationsForVerse(all, 'JHN', 3, 1).map((i) => i.id)).toEqual(['wide']);
  });

  it('finds an introduction and items by theme', () => {
    expect(introductionFor(all, 'JHN')?.id).toBe('intro');
    expect(introductionFor(all, 'GEN')).toBeUndefined();
    expect(itemsForTheme(all, 'peace').map((i) => i.id)).toEqual(['wide']);
  });

  it('picks a dated devotional, otherwise rotates one per day', () => {
    const d1 = item({ id: 'a', kind: 'devotional' });
    const d2 = item({ id: 'b', kind: 'devotional' });
    const xmas = item({ id: 'xmas', kind: 'devotional', date: '2026-12-25' });
    const list = [d1, d2, xmas];
    expect(devotionalForDate(list, new Date(2026, 11, 25))?.id).toBe('xmas');
    const day1 = devotionalForDate(list, new Date(2026, 11, 12))?.id;
    const day2 = devotionalForDate(list, new Date(2026, 11, 13))?.id;
    expect(new Set([day1, day2])).toEqual(new Set(['a', 'b']));
    expect(devotionalForDate([], new Date())).toBeUndefined();
  });
});
