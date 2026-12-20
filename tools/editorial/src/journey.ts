import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
  JOURNEY_DAYS,
  parseJourneyFile,
  type EditorialStatus,
  type JourneyBundle,
  type JourneyDay,
} from '@lumen/core';

/** The Psalms journey (D-34): `content/journeys/psalms/psalm-001.md` … `psalm-150.md`. */
export const JOURNEY_DIR = ['journeys', 'psalms'];

export interface JourneyFileResult {
  path: string;
  day?: JourneyDay;
  status?: EditorialStatus;
  errors: string[];
}

export function collectJourney(contentDir: string): JourneyFileResult[] {
  const dir = join(contentDir, ...JOURNEY_DIR);
  let names: string[];
  try {
    names = readdirSync(dir).filter((n) => n.endsWith('.md') && n !== 'README.md');
  } catch {
    return [];
  }
  const results = names.sort().map((name): JourneyFileResult => {
    const path = [...JOURNEY_DIR, name].join('/');
    const r = parseJourneyFile(basename(name, '.md'), readFileSync(join(dir, name), 'utf8'));
    return r.ok ? { path, day: r.day, status: r.status, errors: [] } : { path, errors: r.errors };
  });
  const seen = new Map<number, string>();
  for (const r of results) {
    if (!r.day) continue;
    const other = seen.get(r.day.day);
    if (other) r.errors.push(`day ${r.day.day} is also in ${other}`);
    else seen.set(r.day.day, r.path);
  }
  return results;
}

/**
 * What goes into the app. Production: published days only; a day without a reviewed text
 * still shows its psalm and a general question. Development also shows drafts in review.
 */
export function buildJourney(
  results: readonly JourneyFileResult[],
  { production }: { production: boolean },
): { ok: true; bundle: JourneyBundle } | { ok: false; errors: string[] } {
  const errors = results.flatMap((r) => r.errors.map((e) => `${r.path}: ${e}`));
  if (errors.length) return { ok: false, errors };
  const days = results
    .filter((r) => r.day && (production ? r.status === 'published' : r.status !== 'draft'))
    .map((r) => r.day!)
    .filter((d) => d.day <= JOURNEY_DAYS)
    .sort((a, b) => a.day - b.day);
  return {
    ok: true,
    bundle: { formatVersion: 1, includesPending: days.some((d) => d.pending), days },
  };
}
