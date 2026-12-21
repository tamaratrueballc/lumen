import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import {
  parseEditorialFile,
  type EditorialBundle,
  type EditorialItem,
  type EditorialKind,
  type EditorialStatus,
} from '@lumen/core';
import { checkQuotes } from './quotes';

/** Folder for each kind, inside `content/` and inside `content/demo/`. */
export const KIND_FOLDERS: Record<string, EditorialKind> = {
  explanations: 'explanation',
  introductions: 'introduction',
  devotionals: 'devotional',
};

export interface FileResult {
  path: string;
  item?: EditorialItem;
  status?: EditorialStatus;
  errors: string[];
}

function markdownFiles(dir: string): string[] {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return [];
  }
  return names.flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return markdownFiles(path);
    return name.endsWith('.md') && name !== 'README.md' ? [path] : [];
  });
}

/**
 * Reads every content file and checks it, plus the rules that span files:
 * the folder matches the kind, Scripture quotations match the app's text, DEMO samples live only in `content/demo/`, ids are unique,
 * and a devotional date is used once.
 */
export function collect(contentDir: string, bibleDir: string): FileResult[] {
  // Read by their own builders, or (daily: month files, D-41) uploaded in the admin panel.
  const isMusic = (rel: string[]) =>
    rel[0] === 'music' ||
    rel[0] === 'journeys' ||
    rel[0] === 'verses' ||
    rel[0] === 'daily' ||
    (rel[0] === 'demo' && rel[1] === 'music');
  const files = markdownFiles(contentDir).filter(
    (path) => !isMusic(relative(contentDir, path).split(sep)),
  );
  const results: FileResult[] = files.map((path) => {
    const rel = relative(contentDir, path).split(sep);
    const inDemo = rel[0] === 'demo';
    const folder = inDemo ? rel[1] : rel[0];
    const r = parseEditorialFile(basename(path, '.md'), readFileSync(path, 'utf8'));
    const errors = r.ok ? [] : [...r.errors];
    const expectedKind = folder ? KIND_FOLDERS[folder] : undefined;
    if (!expectedKind || rel.length !== (inDemo ? 3 : 2))
      errors.push(`must be directly in one of: ${Object.keys(KIND_FOLDERS).join(', ')}`);
    if (r.ok) {
      if (expectedKind && r.item.kind !== expectedKind)
        errors.push(`kind is "${r.item.kind}" but the file is in "${folder}"`);
      if (inDemo && !r.item.demo) errors.push('files in content/demo/ must say demo: true');
      if (!inDemo && r.item.demo) errors.push('demo: true is only allowed in content/demo/');
      errors.push(...checkQuotes(r.item.blocks, bibleDir));
      if (r.item.demo && !r.item.title.startsWith('DEMO'))
        errors.push('the title of a DEMO sample must start with "DEMO"');
    }
    return {
      path: relative(contentDir, path),
      ...(r.ok ? { item: r.item, status: r.status } : {}),
      errors,
    };
  });

  const seenIds = new Map<string, string>();
  const seenDates = new Map<string, string>();
  for (const r of results) {
    if (!r.item) continue;
    const id = seenIds.get(r.item.id);
    if (id) r.errors.push(`id "${r.item.id}" is also used by ${id}`);
    else seenIds.set(r.item.id, r.path);
    if (r.item.date && r.status === 'published') {
      const other = seenDates.get(r.item.date);
      if (other) r.errors.push(`date ${r.item.date} is also used by ${other}`);
      else seenDates.set(r.item.date, r.path);
    }
  }
  return results.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * What goes into the app. Production: published items only, never DEMO samples.
 * Development also includes drafts waiting for review (`in_review`), marked as such,
 * so the reviewer can read them in the app. Any file with errors stops the build.
 */
export function buildBundle(
  results: readonly FileResult[],
  { production }: { production: boolean },
): { ok: true; bundle: EditorialBundle } | { ok: false; errors: string[] } {
  const errors = results.flatMap((r) => r.errors.map((e) => `${r.path}: ${e}`));
  if (errors.length) return { ok: false, errors };
  const shown = (r: FileResult) =>
    production ? r.status === 'published' && !r.item?.demo : r.status !== 'draft';
  const items = results
    .filter((r) => r.item && shown(r))
    .map((r) => r.item!)
    .sort((a, b) => a.id.localeCompare(b.id));
  return {
    ok: true,
    bundle: {
      formatVersion: 1,
      includesDemo: items.some((i) => i.demo),
      includesPending: items.some((i) => i.pending),
      items,
    },
  };
}
