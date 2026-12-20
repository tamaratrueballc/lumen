#!/usr/bin/env node
// Review desk (D-39): publishes the files Paul approved in the admin panel.
// Plain Node, no dependencies, so the hourly GitHub task can check for work without installing
// anything. The same fingerprint is used by the panel's list (src/review.ts).
//
//   node tools/editorial/review-sync.mjs <content dir> <approved.json> [--check]
//
// approved.json is the answer of ops.approved_reviews(): [{ item_path, content_hash, approved_on }].
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REVIEW_FIELDS = /^(status|reviewed_at|review):.*$/;

/** Splits a Markdown file into its front matter lines and the rest. */
function split(text) {
  const normalised = text.replace(/\r\n?/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(normalised);
  if (!match) return null;
  return { meta: match[1].split('\n'), rest: normalised.slice(match[0].length) };
}

/**
 * Fingerprint of what a reviewer reads: the whole file except the review fields themselves
 * (status, reviewed_at, review), so publishing does not change it but any edit does.
 */
export function reviewHash(text) {
  const parts = split(text);
  const basis = parts
    ? `${parts.meta.filter((l) => !REVIEW_FIELDS.test(l)).join('\n')}\n---\n${parts.rest}`
    : text.replace(/\r\n?/g, '\n');
  return createHash('sha256').update(basis, 'utf8').digest('hex');
}

export function statusOf(text) {
  const parts = split(text);
  const line = parts?.meta.find((l) => l.startsWith('status:'));
  return line ? line.slice('status:'.length).trim() : null;
}

/** The file with `status: published` and `reviewed_at`, everything else unchanged. */
export function publishSource(text, approvedOn) {
  const parts = split(text);
  if (!parts) throw new Error('no front matter');
  const meta = [];
  for (const line of parts.meta) {
    if (line.startsWith('reviewed_at:')) continue;
    if (line.startsWith('status:')) {
      meta.push('status: published', `reviewed_at: ${approvedOn}`);
      continue;
    }
    meta.push(line);
  }
  return `---\n${meta.join('\n')}\n---\n${parts.rest}`;
}

/**
 * Decides, for each approval, whether its file can be published now. A file is published only if
 * it is still waiting for review and its text is exactly the one that was approved.
 */
export function planApprovals(contentDir, approvals) {
  const root = resolve(contentDir);
  const plan = [];
  for (const a of approvals) {
    const path = String(a.item_path ?? '');
    const file = resolve(root, path);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(a.approved_on) ? a.approved_on : null;
    if (!path.endsWith('.md') || path.includes('..') || !file.startsWith(root + sep) || !date) {
      plan.push({ path, action: 'skip', reason: 'invalid' });
      continue;
    }
    if (!existsSync(file)) {
      plan.push({ path, action: 'skip', reason: 'missing' });
      continue;
    }
    const text = readFileSync(file, 'utf8');
    const status = statusOf(text);
    if (status === 'published') plan.push({ path, action: 'skip', reason: 'published' });
    else if (status !== 'in_review')
      plan.push({ path, action: 'skip', reason: `status ${status}` });
    else if (reviewHash(text) !== a.content_hash)
      plan.push({ path, action: 'skip', reason: 'changed since review' });
    else plan.push({ path, action: 'publish', file, date });
  }
  return plan;
}

export function applyPlan(plan) {
  for (const p of plan)
    if (p.action === 'publish')
      writeFileSync(p.file, publishSource(readFileSync(p.file, 'utf8'), p.date));
  return plan.filter((p) => p.action === 'publish').length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [contentDir, approvedFile, flag] = process.argv.slice(2);
  if (!contentDir || !approvedFile) {
    console.error('usage: review-sync.mjs <content dir> <approved.json> [--check]');
    process.exit(2);
  }
  const approvals = JSON.parse(readFileSync(approvedFile, 'utf8'));
  if (!Array.isArray(approvals)) {
    console.error('approved.json is not a list (is the review desk set up in Supabase?)');
    process.exit(1);
  }
  const plan = planApprovals(contentDir, approvals);
  for (const p of plan.filter((x) => x.action === 'publish' || x.reason !== 'published'))
    console.log(
      `${p.action === 'publish' ? '→ publish' : '· skip'} ${p.path}${p.reason ? ` (${p.reason})` : ''}`,
    );
  const count =
    flag === '--check' ? plan.filter((p) => p.action === 'publish').length : applyPlan(plan);
  console.log(`to_publish=${count}`);
}
