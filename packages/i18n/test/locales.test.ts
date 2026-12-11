import { describe, expect, it } from 'vitest';
import en from '../src/locales/en.json';
import es from '../src/locales/es.json';
import { pickLocale } from '../src';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, value);
    else for (const [k, v] of flatten(value, path)) out.set(k, v);
  }
  return out;
}

const interpolations = (s: string) =>
  [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort();

describe('locales', () => {
  const base = flatten(en as Tree);
  const spanish = flatten(es as Tree);

  it('English has content and no empty strings', () => {
    expect(base.size).toBeGreaterThan(50);
    for (const [key, value] of base) expect(value.trim(), key).not.toBe('');
  });

  it('Spanish only contains keys that exist in English', () => {
    for (const key of spanish.keys()) expect(base.has(key), key).toBe(true);
  });

  it('Spanish keeps the same interpolation variables', () => {
    for (const [key, value] of spanish)
      expect(interpolations(value), key).toEqual(interpolations(base.get(key)!));
  });
});

describe('pickLocale', () => {
  it('uses English until Spanish is enabled', () => {
    expect(pickLocale(['es-ES', 'en-GB'])).toBe('en');
    expect(pickLocale(['fr-FR'])).toBe('en');
    expect(pickLocale([])).toBe('en');
  });
});
