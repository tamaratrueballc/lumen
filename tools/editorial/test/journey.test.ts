import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildJourney, collectJourney } from '../src/journey';

const day = (n: number, status: string, extra = '') =>
  `---\njourney: psalms\nday: ${n}\ntitle: Day ${n}\nprompt: What stays with you today?\nauthor: Claude (AI)\ndrafted_with: ai\nreviewer: Paul\nstatus: ${status}\n${extra}---\n\nA paragraph.\n`;

function contentWith(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'journey-'));
  const dir = join(root, 'journeys', 'psalms');
  mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return root;
}

describe('Psalms journey content', () => {
  it('builds published days for the stores and drafts in review for development', () => {
    const results = collectJourney(
      contentWith({
        'psalm-001.md': day(1, 'published', 'reviewed_at: 2026-12-20\n'),
        'psalm-002.md': day(2, 'in_review'),
        'psalm-003.md': day(3, 'draft'),
      }),
    );
    const store = buildJourney(results, { production: true });
    const dev = buildJourney(results, { production: false });
    expect(store.ok && store.bundle.days.map((d) => d.day)).toEqual([1]);
    expect(store.ok && store.bundle.includesPending).toBe(false);
    expect(dev.ok && dev.bundle.days.map((d) => d.day)).toEqual([1, 2]);
    expect(dev.ok && dev.bundle.includesPending).toBe(true);
  });

  it('stops the build on a broken file', () => {
    const results = collectJourney(contentWith({ 'psalm-9.md': day(9, 'in_review') }));
    const built = buildJourney(results, { production: false });
    expect(built.ok).toBe(false);
  });
});
