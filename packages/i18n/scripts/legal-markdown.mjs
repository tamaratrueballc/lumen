#!/usr/bin/env node
// Writes readable copies of the legal documents to docs/legal/*.md (generated; the JSON in
// packages/i18n/src/legal is the source the app ships). Run: pnpm legal:md  (--check in CI).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const files = { terms: 'terms.en.json', privacy: 'privacy.en.json' };
let stale = false;

for (const [name, file] of Object.entries(files)) {
  const doc = JSON.parse(readFileSync(join(root, 'packages/i18n/src/legal', file), 'utf8'));
  const lines = [
    `<!-- Generated from packages/i18n/src/legal/${file} by \`pnpm legal:md\`. Edit the JSON, not this file. -->`,
    '',
    `# ${doc.title}`,
    '',
    `Version ${doc.version} · last updated ${doc.updated} · **${doc.status}**`,
  ];
  for (const section of doc.sections) {
    lines.push('', `## ${section.heading}`, '');
    section.body.forEach((line, i) => {
      const isItem = line.startsWith('- ');
      const prevItem = i > 0 && section.body[i - 1].startsWith('- ');
      if (i > 0 && !(isItem && prevItem)) lines.push('');
      lines.push(line);
    });
  }
  const out = `${lines.join('\n')}\n`;
  const target = join(root, 'docs/legal', `${name}.md`);
  if (process.argv.includes('--check')) {
    let current = '';
    try {
      current = readFileSync(target, 'utf8');
    } catch {
      // Missing file: it is out of date.
    }
    if (current !== out) stale = true;
  } else writeFileSync(target, out);
}
if (stale) {
  console.error('docs/legal is out of date: run `pnpm legal:md`.');
  process.exit(1);
}
console.log(
  process.argv.includes('--check') ? 'Legal copies are up to date.' : 'Legal copies written.',
);
