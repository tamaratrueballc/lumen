import privacy from './privacy.en.json';
import terms from './terms.en.json';

/**
 * Legal documents shown in the app (English base). They are content, not UI strings, so they
 * live apart from the locale files. Placeholders in [BRACKETS] must be filled before publication.
 * Body lines that start with "- " are list items.
 */
export interface LegalSection {
  heading: string;
  body: string[];
}

export interface LegalDocument {
  id: 'terms' | 'privacy_policy';
  version: string;
  status: string;
  title: string;
  updated: string;
  sections: LegalSection[];
}

export const LEGAL_DOCUMENTS = {
  terms: terms as LegalDocument,
  privacy: privacy as LegalDocument,
} as const;

export type LegalDocumentKey = keyof typeof LEGAL_DOCUMENTS;

export function isLegalDocumentKey(value: unknown): value is LegalDocumentKey {
  return value === 'terms' || value === 'privacy';
}

/**
 * Versions recorded in private.user_consents at sign-up. The explicit consent to store data that
 * may reveal religious beliefs (GDPR art. 9) is given under the current Privacy Policy.
 * Must match ops.app_configuration 'legal.document_versions'.
 */
export const LEGAL_VERSIONS = {
  terms: LEGAL_DOCUMENTS.terms.version,
  privacy_policy: LEGAL_DOCUMENTS.privacy.version,
  religious_data: LEGAL_DOCUMENTS.privacy.version,
} as const;

/** Placeholders still to be filled in a document, e.g. "[TAX ID]". */
export function legalPlaceholders(doc: LegalDocument): string[] {
  const found = new Set<string>();
  for (const section of doc.sections)
    for (const line of section.body)
      for (const m of line.matchAll(/\[[A-Z][^\]]*\]/g)) found.add(m[0]);
  return [...found];
}
