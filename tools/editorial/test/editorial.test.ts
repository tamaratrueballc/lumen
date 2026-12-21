import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildBundle, collect } from '../src/collect';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const BIBLE = join(ROOT, 'apps/mobile/assets/bible');

const doc = (meta: Record<string, string>, body: string) =>
  `---\n${Object.entries(meta)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n')}\n---\n\n${body}\n`;

const base = {
  kind: 'explanation',
  title: 'Loved by God',
  summary: 'What these verses say about the love of God.',
  passage: 'John 3:16-21',
  author: 'Ana Author',
  reviewer: 'Rui Reviewer',
  reviewed_at: '2026-12-01',
  status: 'published',
  sources: '[A commentary]',
};
const withoutPassage: Record<string, string> = Object.fromEntries(
  Object.entries(base).filter(([k]) => k !== 'passage'),
);
const quote = (text: string, cite: string) => `A paragraph.\n\n> ${text}\n> — ${cite}`;
const JOHN_3_16 =
  'For God so loved the world that He gave His one and only Son, that everyone who believes in Him shall not perish but have eternal life.';

function tree(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'lumen-content-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

describe('collecting content', () => {
  it('accepts a correct explanation with an exact BSB quotation', () => {
    const [r] = collect(
      tree({ 'explanations/john-3.md': doc(base, quote(JOHN_3_16, 'John 3:16, BSB')) }),
      BIBLE,
    );
    expect(r?.errors).toEqual([]);
    expect(r?.item?.id).toBe('john-3');
  });

  it('accepts part of a verse but not a changed word', () => {
    const part = collect(
      tree({
        'explanations/a.md': doc(base, quote('For God so loved the world', 'John 3:16, BSB')),
      }),
      BIBLE,
    );
    expect(part[0]?.errors).toEqual([]);
    const changed = collect(
      tree({
        'explanations/a.md': doc(base, quote('For God so loved the whole world', 'John 3:16, BSB')),
      }),
      BIBLE,
    );
    expect(changed[0]?.errors).toEqual([expect.stringMatching(/word for word/)]);
  });

  it('refuses KJV quotations, which the app does not carry', () => {
    const [r] = collect(
      tree({ 'explanations/a.md': doc(base, quote('For God so loved', 'John 3:16, KJV')) }),
      BIBLE,
    );
    expect(r?.errors).toEqual([expect.stringMatching(/not in the app/)]);
  });

  it('checks the folder, the DEMO rules, ids and devotional dates', () => {
    const results = collect(
      tree({
        'devotionals/wrong-folder.md': doc(base, 'Text.'),
        'explanations/sample.md': doc({ ...base, demo: 'true', title: 'DEMO — x' }, 'Text.'),
        'demo/explanations/sample-2.md': doc({ ...base, title: 'Not marked' }, 'Text.'),
        'demo/devotionals/d1.md': doc(
          { ...base, kind: 'devotional', demo: 'true', title: 'DEMO — a', date: '2026-12-25' },
          'Text.',
        ),
        'demo/devotionals/d2.md': doc(
          { ...base, kind: 'devotional', demo: 'true', title: 'DEMO — b', date: '2026-12-25' },
          'Text.',
        ),
        'explanations/dup.md': doc(base, 'Text.'),
        'introductions/dup.md': doc(
          { ...withoutPassage, kind: 'introduction', book: 'John' },
          'Text.',
        ),
      }),
      BIBLE,
    );
    const by = Object.fromEntries(results.map((r) => [r.path, r.errors.join(' | ')]));
    expect(by['devotionals/wrong-folder.md']).toMatch(/is in "devotionals"/);
    expect(by['explanations/sample.md']).toMatch(/only allowed in content\/demo/);
    expect(by['demo/explanations/sample-2.md']).toMatch(/must say demo: true/);
    expect(by['demo/devotionals/d2.md']).toMatch(/date 2026-12-25 is also used/);
    expect(by['introductions/dup.md']).toMatch(/also used by/);
  });

  it('leaves month files in content/daily to the admin panel (D-41)', () => {
    const results = collect(
      tree({
        'explanations/john-3.md': doc(base, quote(JOHN_3_16, 'John 3:16, BSB')),
        'daily/2027-01.md': '# January 2027\n\n## 2027-01-01\n',
      }),
      BIBLE,
    );
    expect(results.map((r) => r.path)).toEqual(['explanations/john-3.md']);
  });
});

describe('building', () => {
  const dir = tree({
    'explanations/real.md': doc(base, 'Text.'),
    'explanations/draft.md': doc({ ...base, status: 'draft' }, 'Text.'),
    'explanations/waiting.md': doc({ ...base, status: 'in_review', drafted_with: 'ai' }, 'Text.'),
    'demo/explanations/sample.md': doc({ ...base, demo: 'true', title: 'DEMO — x' }, 'Text.'),
  });

  it('production has published items only; development adds DEMO and drafts in review', () => {
    const dev = buildBundle(collect(dir, BIBLE), { production: false });
    expect(dev.ok && dev.bundle.items.map((i) => i.id)).toEqual(['real', 'sample', 'waiting']);
    expect(dev.ok && dev.bundle.includesDemo && dev.bundle.includesPending).toBe(true);
    const prod = buildBundle(collect(dir, BIBLE), { production: true });
    expect(prod.ok && prod.bundle.items.map((i) => i.id)).toEqual(['real']);
    expect(prod.ok && (prod.bundle.includesDemo || prod.bundle.includesPending)).toBe(false);
  });

  it('builds nothing while any file has a problem', () => {
    const broken = tree({ 'explanations/x.md': doc({ ...base, passage: 'John 99' }, 'Text.') });
    expect(buildBundle(collect(broken, BIBLE), { production: false }).ok).toBe(false);
  });

  it('the content in the app is exactly what content/ builds', () => {
    const built = buildBundle(collect(join(ROOT, 'content'), BIBLE), { production: false });
    expect(built.ok).toBe(true);
    const shipped = JSON.parse(
      readFileSync(join(ROOT, 'apps/mobile/assets/content/editorial.json'), 'utf8'),
    ) as unknown;
    expect(built.ok && built.bundle).toEqual(shipped);
  });
});
