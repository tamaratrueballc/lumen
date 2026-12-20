import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildDailyVerses, collectDailyVerses } from '../src/verses';

const header = (status: string, extra = '') =>
  `---\nlist: verse-of-the-day\nauthor: Claude (AI)\ndrafted_with: ai\nreviewer: Paul\nstatus: ${status}\n${extra}---\n`;

function setup(status: string, lines: string[], extra = '') {
  const root = mkdtempSync(join(tmpdir(), 'verses-'));
  mkdirSync(join(root, 'content', 'verses'), { recursive: true });
  writeFileSync(
    join(root, 'content', 'verses', 'verse-of-the-day.md'),
    `${header(status, extra)}\n${lines.join('\n')}\n`,
  );
  const verses = Array.from({ length: 31 }, (_, i) => ({ n: i + 1, t: `v${i + 1}` }));
  for (const t of ['bsb', 'web']) {
    mkdirSync(join(root, 'bible', t), { recursive: true });
    writeFileSync(
      join(root, 'bible', t, 'GEN.json'),
      JSON.stringify({ chapters: Array.from({ length: 12 }, (_, i) => ({ n: i + 1, v: verses })) }),
    );
  }
  return collectDailyVerses(join(root, 'content'), join(root, 'bible'));
}

const lines = Array.from(
  { length: 366 },
  (_, i) => `Genesis ${(i % 12) + 1}:${Math.floor(i / 12) + 1}`,
);

describe('verse of the day list', () => {
  it('keeps a list in review out of release builds', () => {
    const r = setup('in_review', lines);
    expect(r?.errors).toEqual([]);
    const dev = buildDailyVerses(r, { production: false });
    expect(dev.ok && dev.bundle.references.length).toBe(366);
    expect(dev.ok && dev.bundle.includesPending).toBe(true);
    const prod = buildDailyVerses(r, { production: true });
    expect(prod.ok && prod.bundle.references.length).toBe(0);
  });

  it('ships a published list', () => {
    const r = setup('published', lines, 'reviewed_at: 2026-12-21\n');
    const prod = buildDailyVerses(r, { production: true });
    expect(prod.ok && prod.bundle.includesPending).toBe(false);
    expect(prod.ok && prod.bundle.references.length).toBe(366);
  });

  it('rejects a verse the Bible in the app does not have', () => {
    const r = setup('in_review', [...lines.slice(0, 365), 'Genesis 12:40']);
    expect(r?.errors.join(' ')).toMatch(/Genesis 12:40 is not in BSB/);
    expect(buildDailyVerses(r, { production: false }).ok).toBe(false);
  });
});
