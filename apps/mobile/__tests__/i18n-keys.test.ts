/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import en from '@lumen/i18n/locales/en.json';

type Tree = { [key: string]: string | Tree };
const has = (tree: Tree, key: string) =>
  key
    .split('.')
    .reduce<Tree | string | undefined>(
      (node, part) => (typeof node === 'object' ? node[part] : undefined),
      tree,
    ) !== undefined;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) ? [path] : [];
  });
}

describe('i18n keys', () => {
  const root = join(__dirname, '..');
  const sources = [...files(join(root, 'app')), ...files(join(root, 'src'))];
  const keys = new Set<string>();
  for (const file of sources) {
    for (const m of readFileSync(file, 'utf8').matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g))
      keys.add(m[1]!);
  }

  it('finds translation calls in the app', () => {
    expect(keys.size).toBeGreaterThan(40);
  });

  it.each([...keys])('"%s" exists in en.json', (key) => {
    // A plural key (i18next) is stored as key_one / key_other.
    const plural = has(en as Tree, `${key}_one`) && has(en as Tree, `${key}_other`);
    expect(has(en as Tree, key) || plural).toBe(true);
  });
});
