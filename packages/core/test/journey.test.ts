import { describe, expect, it } from 'vitest';
import { canOpenJourneyDay, journeyDaysDone, parseJourneyFile, suggestedJourneyDay } from '../src';

const file = (meta: string, body = 'A short paragraph.') =>
  `---\njourney: psalms\n${meta}\n---\n\n${body}\n`;
const DRAFT =
  'day: 23\ntitle: The shepherd\nprompt: Where do you need to be led today?\nauthor: Claude (AI)\ndrafted_with: ai\nreviewer: Paul\nstatus: in_review';

describe('parseJourneyFile', () => {
  it('reads a draft', () => {
    const r = parseJourneyFile('psalm-023', file(DRAFT));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.day).toMatchObject({ day: 23, aiDrafted: true, pending: true, reviewer: 'Paul' });
      expect(r.status).toBe('in_review');
    }
  });

  it('wants the file name to match the day', () => {
    const r = parseJourneyFile('psalm-23', file(DRAFT));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]).toContain('psalm-023.md');
  });

  it('needs a review date and another person to publish', () => {
    const r = parseJourneyFile(
      'psalm-001',
      file(
        'day: 1\ntitle: Two paths\nprompt: Which path are you on today?\nauthor: Paul\nreviewer: Paul\nstatus: published',
      ),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(' ')).toMatch(/reviewed_at.*different person/);
  });

  it('refuses quotations and unknown fields', () => {
    expect(parseJourneyFile('psalm-023', file(DRAFT, '> Words\n> — Psalm 23:1, BSB')).ok).toBe(
      false,
    );
    expect(parseJourneyFile('psalm-023', file(`${DRAFT}\npsalm: 23`)).ok).toBe(false);
  });
});

describe('progress', () => {
  it('suggests the first day not done', () => {
    expect(suggestedJourneyDay({})).toBe(1);
    expect(suggestedJourneyDay({ 1: '2026-12-20', 2: '2026-12-20', 4: '2026-12-21' })).toBe(3);
    const all = Object.fromEntries(Array.from({ length: 150 }, (_, i) => [i + 1, '2026-12-20']));
    expect(suggestedJourneyDay(all)).toBe(150);
    expect(journeyDaysDone(all)).toBe(150);
  });

  it('opens the first seven days to everyone', () => {
    expect(canOpenJourneyDay(7, { premium: false })).toBe(true);
    expect(canOpenJourneyDay(8, { premium: false })).toBe(false);
    expect(canOpenJourneyDay(150, { premium: true })).toBe(true);
  });
});
