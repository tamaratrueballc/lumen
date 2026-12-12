/**
 * Human-written study content → app.
 *
 *   pnpm content:check                 # check every file in content/
 *   pnpm content:build                 # build published items (with DEMO samples) into the app
 *   pnpm content:build --production    # the same without DEMO samples (for store builds)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { buildBundle, collect } from './collect';
import { buildMusicBundle, collectMusic, writeMusic } from './music';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const CONTENT = join(ROOT, 'content');
const APP = join(ROOT, 'apps/mobile');
export const OUTPUT = join(APP, 'assets/content/editorial.json');

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { production: { type: 'boolean', default: false } },
});
const command = positionals[0];
const results = collect(CONTENT, join(APP, 'assets/bible'));
const music = collectMusic(CONTENT);

if (command === 'check') {
  let failed = 0;
  for (const r of results) {
    const label = r.status ?? 'invalid';
    console.log(
      `${r.errors.length ? '✘' : '✔'} ${r.path} (${label}${r.item?.demo ? ', DEMO' : ''})`,
    );
    for (const e of r.errors) console.log(`    ${e}`);
    if (r.errors.length) failed++;
  }
  for (const r of music) {
    const label = [
      r.status ?? 'invalid',
      r.track?.demo ? 'DEMO' : '',
      r.track?.unverified ? 'licence not verified' : '',
    ]
      .filter(Boolean)
      .join(', ');
    console.log(`${r.errors.length ? '✘' : '✔'} ${r.path} (${label})`);
    for (const e of r.errors) console.log(`    ${e}`);
    if (r.errors.length) failed++;
  }
  console.log(`\n${results.length + music.length} files, ${failed} with problems.`);
  process.exit(failed ? 1 : 0);
} else if (command === 'build') {
  const built = buildBundle(results, { production: values.production });
  if (!built.ok) {
    for (const e of built.errors) console.error(e);
    console.error('\nNothing was built. Fix the files above (pnpm content:check).');
    process.exit(1);
  }
  const builtMusic = buildMusicBundle(music, { production: values.production });
  if (!builtMusic.ok) {
    for (const e of builtMusic.errors) console.error(e);
    console.error('\nNothing was built. Fix the files above (pnpm content:check).');
    process.exit(1);
  }
  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeMusic(APP, builtMusic.bundle, builtMusic.audio);
  const { tracks } = builtMusic.bundle;
  const musicNotes = [
    builtMusic.bundle.includesDemo ? 'DEMO samples' : '',
    builtMusic.bundle.includesUnverified ? 'recordings whose licence is not verified' : '',
  ].filter(Boolean);
  console.log(
    `${tracks.length} ${tracks.length === 1 ? 'track' : 'tracks'} → apps/mobile/assets/music${musicNotes.length ? `  (includes ${musicNotes.join(' and ')}: not for release)` : ''}`,
  );
  writeFileSync(OUTPUT, `${JSON.stringify(built.bundle)}\n`);
  const { items, includesDemo, includesPending } = built.bundle;
  const notes = [
    includesDemo ? 'DEMO samples' : '',
    includesPending ? `${items.filter((i) => i.pending).length} drafts waiting for review` : '',
  ].filter(Boolean);
  console.log(
    `${items.length} items → ${OUTPUT}${notes.length ? `  (includes ${notes.join(' and ')}: not for release)` : ''}`,
  );
} else {
  console.error('Usage: editorial check | build [--production]');
  process.exit(2);
}
