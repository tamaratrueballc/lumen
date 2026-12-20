import { describe, expect, it } from 'vitest';
import reviewBundle from './generated/review-items.json';
import { changesForClaude, inlineSpans, reviewFilter, reviewState } from './review-state';

const h = 'a'.repeat(64);

describe('review desk', () => {
  it('knows where each text stands', () => {
    expect(reviewState(h, undefined)).toBe('pending');
    expect(reviewState(h, { content_hash: h, decision: 'approved' })).toBe('approved');
    expect(reviewState(h, { content_hash: h, decision: 'changes_requested' })).toBe('changes');
    const edited = reviewState(h, { content_hash: 'b'.repeat(64), decision: 'approved' });
    expect(edited).toBe('edited');
    expect(reviewFilter(edited)).toBe('pending');
  });

  it('copies the changes asked for Claude', () => {
    expect(
      changesForClaude('Changes:', [
        { path: 'devotionals/be-still.md', title: 'Be still', comment: 'Shorter.' },
      ]),
    ).toBe('Changes:\n\n- content/devotionals/be-still.md (Be still): Shorter.');
    expect(inlineSpans('1. **Genesis 1:1** — In the beginning')).toEqual([
      { text: '1. ', bold: false },
      { text: 'Genesis 1:1', bold: true },
      { text: ' — In the beginning', bold: false },
    ]);
  });

  it('has the texts waiting for review, each with a fingerprint', () => {
    const items = (reviewBundle as { items: { path: string; hash: string }[] }).items;
    expect(items.length).toBeGreaterThan(0);
    for (const i of items) expect(i.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(items.some((i) => i.path === 'verses/verse-of-the-day.md')).toBe(true);
  });
});
