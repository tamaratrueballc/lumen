/// <reference types="node" />
import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENTS, LEGAL_VERSIONS, legalPlaceholders } from '../src';

describe('legal documents', () => {
  it.each(Object.entries(LEGAL_DOCUMENTS))('%s is well formed', (_key, doc) => {
    expect(doc.version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(doc.sections.length).toBeGreaterThan(3);
    for (const section of doc.sections) {
      expect(section.heading.trim()).not.toBe('');
      expect(section.body.length).toBeGreaterThan(0);
    }
  });

  it('records consent against the current versions', () => {
    expect(LEGAL_VERSIONS).toEqual({
      terms: LEGAL_DOCUMENTS.terms.version,
      privacy_policy: LEGAL_DOCUMENTS.privacy.version,
      religious_data: LEGAL_DOCUMENTS.privacy.version,
    });
  });

  it('lists the placeholders still to fill before publication', () => {
    expect(legalPlaceholders(LEGAL_DOCUMENTS.privacy)).toContain('[OPERATOR LEGAL NAME]');
  });

  it('covers the GDPR essentials in the privacy policy', () => {
    const text = JSON.stringify(LEGAL_DOCUMENTS.privacy);
    for (const needle of [
      'art. 9(2)(a)',
      'www.aepd.es',
      'Export my data',
      'Delete account',
      '14 years',
    ])
      expect(text).toContain(needle);
  });
});

describe('legal versions in the database', () => {
  it('match the latest migration that sets legal.document_versions', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const dir = join(__dirname, '..', '..', '..', 'supabase', 'migrations');
    const latest = readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort()
      .map((f) => readFileSync(join(dir, f), 'utf8'))
      .filter((sql) => sql.includes('legal.document_versions'))
      .at(-1)!;
    const json = /'(\{"terms"[^']+\})'/.exec(latest)![1]!;
    expect(JSON.parse(json)).toEqual(LEGAL_VERSIONS);
  });
});
