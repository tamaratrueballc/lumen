import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyPlan, planApprovals, publishSource, reviewHash } from '../review-sync.mjs';
import { collectReviewItems } from '../src/review';

const draft = `---
journey: psalms
day: 1
title: Two paths
prompt: Which path?
author: Claude (AI)
drafted_with: ai
reviewer: Paul
status: in_review
---

Blessed is the one.
`;

function contentWith(text: string) {
  const root = mkdtempSync(join(tmpdir(), 'review-'));
  mkdirSync(join(root, 'journeys', 'psalms'), { recursive: true });
  writeFileSync(join(root, 'journeys', 'psalms', 'psalm-001.md'), text);
  return root;
}

describe('review desk', () => {
  it('fingerprints what is read, not the review fields', () => {
    const published = publishSource(draft, '2026-12-21');
    expect(published).toContain('status: published\nreviewed_at: 2026-12-21\n');
    expect(published).toContain('Blessed is the one.');
    expect(reviewHash(published)).toBe(reviewHash(draft));
    expect(reviewHash(draft.replace('Blessed', 'Happy'))).not.toBe(reviewHash(draft));
  });

  it('lists files waiting for review for the panel', () => {
    const root = contentWith(draft);
    const [item] = collectReviewItems(root, join(root, 'bible'));
    expect(item).toMatchObject({
      path: 'journeys/psalms/psalm-001.md',
      kind: 'journey',
      title: '1. Two paths',
      aiDrafted: true,
      hash: reviewHash(draft),
    });
    expect(item!.body).toContain('> Which path?');
  });

  it('publishes only the approved text, once', () => {
    const root = contentWith(draft);
    const approval = {
      item_path: 'journeys/psalms/psalm-001.md',
      content_hash: reviewHash(draft),
      approved_on: '2026-12-21',
    };
    expect(applyPlan(planApprovals(root, [approval]))).toBe(1);
    const file = join(root, 'journeys', 'psalms', 'psalm-001.md');
    expect(readFileSync(file, 'utf8')).toContain('status: published');
    expect(planApprovals(root, [approval])[0]).toMatchObject({
      action: 'skip',
      reason: 'published',
    });
  });

  it('does not publish a text changed after its review, or a path outside content', () => {
    const root = contentWith(draft.replace('Blessed', 'Happy'));
    const plan = planApprovals(root, [
      {
        item_path: 'journeys/psalms/psalm-001.md',
        content_hash: reviewHash(draft),
        approved_on: '2026-12-21',
      },
      { item_path: '../escape.md', content_hash: reviewHash(draft), approved_on: '2026-12-21' },
    ]);
    expect(plan.map((p) => p.action === 'skip' && p.reason)).toEqual([
      'changed since review',
      'invalid',
    ]);
    expect(applyPlan(plan)).toBe(0);
  });
});
