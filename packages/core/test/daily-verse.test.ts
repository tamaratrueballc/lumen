import { describe, expect, it } from 'vitest';
import { dailyVerseIndex, parseDailyVerses } from '../src';

const list = (lines: string[], status = 'in_review') =>
  `---\nlist: verse-of-the-day\nauthor: Claude (AI)\ndrafted_with: ai\nreviewer: Paul\nstatus: ${status}\n---\n\n# comment\n${lines.join('\n')}\n`;
const full = Array.from(
  { length: 366 },
  (_, k) => `Psalm ${(k % 150) + 1}:${Math.floor(k / 150) + 1}`,
);

describe('verse of the day list', () => {
  it('reads 366 references', () => {
    const r = parseDailyVerses(list(full));
    expect(r.ok && r.references.length).toBe(366);
    expect(r.ok && r.aiDrafted).toBe(true);
  });

  it('reports bad lines, repeats, long passages and the wrong count', () => {
    const r = parseDailyVerses(
      list(['Psalm 23:1', 'Psalm 23:1', 'Nowhere 1:1', 'Psalm 23', 'Psalm 119:1-9']),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) {
      const all = r.errors.join('\n');
      expect(all).toMatch(/also on line/);
      expect(all).toMatch(/not a valid reference/);
      expect(all).toMatch(/verses within one chapter/);
      expect(all).toMatch(/longer than 4 verses/);
      expect(all).toMatch(/needs 366/);
    }
  });

  it('keeps each date on the same line every year', () => {
    expect(dailyVerseIndex(new Date(2027, 0, 1))).toBe(0);
    expect(dailyVerseIndex(new Date(2028, 1, 29))).toBe(59);
    expect(dailyVerseIndex(new Date(2027, 2, 1))).toBe(60);
    expect(dailyVerseIndex(new Date(2028, 2, 1))).toBe(60);
    expect(dailyVerseIndex(new Date(2027, 11, 31))).toBe(365);
  });
});
