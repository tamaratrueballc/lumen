/**
 * Run before any store build: fails while the app carries DEMO samples or a Bible
 * translation whose licence a person has not verified (CLAUDE.md, D-23, D-24).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const ASSETS = join(ROOT, 'apps/mobile/assets');
const problems: string[] = [];

const content = JSON.parse(readFileSync(join(ASSETS, 'content/editorial.json'), 'utf8')) as {
  includesDemo: boolean;
  includesPending?: boolean;
};
if (content.includesDemo)
  problems.push('Study content includes DEMO samples: run pnpm content:build --production');
if (content.includesPending)
  problems.push(
    'Study content includes drafts waiting for review: run pnpm content:build --production',
  );

const journey = JSON.parse(readFileSync(join(ASSETS, 'content/journey-psalms.json'), 'utf8')) as {
  includesPending: boolean;
};
if (journey.includesPending)
  problems.push(
    'The Psalms journey includes drafts waiting for review: run pnpm content:build --production',
  );

const verses = JSON.parse(readFileSync(join(ASSETS, 'content/daily-verses.json'), 'utf8')) as {
  includesPending: boolean;
};
if (verses.includesPending)
  problems.push(
    'The verse of the day list is waiting for review: run pnpm content:build --production',
  );

const music = JSON.parse(readFileSync(join(ASSETS, 'content/music.json'), 'utf8')) as {
  includesDemo: boolean;
  includesUnverified: boolean;
};
if (music.includesDemo)
  problems.push('Music includes DEMO samples: run pnpm content:build --production');
if (music.includesUnverified)
  problems.push(
    'Music includes recordings whose licence nobody has verified: verify them (licence: verified), then run pnpm content:build --production',
  );

for (const code of readdirSync(join(ASSETS, 'bible'))) {
  const manifest = JSON.parse(
    readFileSync(join(ASSETS, 'bible', code, 'manifest.json'), 'utf8'),
  ) as { translation: string; licenseStatus: string };
  if (manifest.licenseStatus !== 'verified')
    problems.push(
      `${manifest.translation}: licence is "${manifest.licenseStatus}" — verify it, then run pnpm bible:bundle without --allow-unverified`,
    );
}

if (problems.length) {
  console.error('Not ready for a store build:\n');
  for (const p of problems) console.error(`  ✘ ${p}`);
  process.exit(1);
}
console.log(
  '✔ No DEMO content, no unreviewed drafts, and every recording and bundled translation has a verified licence.',
);
