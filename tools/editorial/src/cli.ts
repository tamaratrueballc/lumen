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

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const CONTENT = join(ROOT, 'content');
export const OUTPUT = join(ROOT, 'apps/mobile/assets/content/editorial.json');

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { production: { type: 'boolean', default: false } },
});
const command = positionals[0];
const results = collect(CONTENT, join(ROOT, 'apps/mobile/assets/bible'));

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
  console.log(`\n${results.length} files, ${failed} with problems.`);
  process.exit(failed ? 1 : 0);
} else if (command === 'build') {
  const built = buildBundle(results, { production: values.production });
  if (!built.ok) {
    for (const e of built.errors) console.error(e);
    console.error('\nNothing was built. Fix the files above (pnpm content:check).');
    process.exit(1);
  }
  mkdirSync(dirname(OUTPUT), { recursive: true });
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
