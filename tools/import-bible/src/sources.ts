import { BOOKS, PROTESTANT_CANON } from '@lumen/core';

export interface BibleSource {
  code: 'BSB' | 'WEB' | 'KJV';
  licenseKey: string;
  /** Official archive (USFM) published by eBible.org. */
  archiveUrl: string;
  archiveFile: string;
  /** Page holding the licence / terms, hashed as evidence. */
  licenseUrl: string;
  /** Books to import (USFM codes). */
  books: readonly string[];
  /** eBible.org's own plain-text export of the same edition, used to cross-check our parser. */
  vplUrl: string;
  vplFile: string;
  /**
   * Books whose chapters in this edition are not numbered 1…N of the catalogue
   * (e.g. KJV "Rest of Esther" runs 10–16). Validation expects exactly this range.
   */
  chapterRanges?: Partial<Record<string, { first: number; last: number }>>;
  /**
   * Shipped inside the app binary. KJV is not: Crown rights apply in the UK, and an app
   * downloaded from a UK store would carry the text even with KJV hidden. It will be a
   * download that UK accounts never receive (docs/DECISIONS.md D-23).
   */
  inApp: boolean;
}

/** Apocrypha in the eBible.org KJV archive, in archive order. */
export const KJV_APOCRYPHA = [
  'TOB',
  'JDT',
  'ESG',
  'WIS',
  'SIR',
  'BAR',
  'S3Y',
  'SUS',
  'BEL',
  '1MA',
  '2MA',
  '1ES',
  'MAN',
  '2ES',
] as const;

const ALL_DC = BOOKS.filter((b) => b.isDeuterocanonical).map((b) => b.code);

export const SOURCES: Record<BibleSource['code'], BibleSource> = {
  BSB: {
    code: 'BSB',
    licenseKey: 'bible.bsb',
    archiveUrl: 'https://ebible.org/Scriptures/engbsb_usfm.zip',
    archiveFile: 'engbsb_usfm.zip',
    vplUrl: 'https://ebible.org/Scriptures/engbsb_vpl.zip',
    vplFile: 'engbsb_vpl.zip',
    licenseUrl: 'https://berean.bible/terms.htm',
    books: PROTESTANT_CANON,
    inApp: true,
  },
  WEB: {
    code: 'WEB',
    licenseKey: 'bible.web',
    archiveUrl: 'https://ebible.org/Scriptures/eng-web_usfm.zip',
    archiveFile: 'eng-web_usfm.zip',
    vplUrl: 'https://ebible.org/Scriptures/eng-web_vpl.zip',
    vplFile: 'eng-web_vpl.zip',
    licenseUrl: 'https://ebible.org/eng-web/copyright.htm',
    // WEB ships the full ecumenical set. The Additions to Daniel (S3Y, SUS, BEL) are not separate
    // books in WEB: they are included in context inside "Daniel (Greek)" (DAG).
    books: [...PROTESTANT_CANON, ...ALL_DC.filter((code) => !['S3Y', 'SUS', 'BEL'].includes(code))],
    chapterRanges: { ESG: { first: 1, last: 10 } },
    inApp: true,
  },
  KJV: {
    code: 'KJV',
    licenseKey: 'bible.kjv',
    archiveUrl: 'https://ebible.org/Scriptures/eng-kjv_usfm.zip',
    archiveFile: 'eng-kjv_usfm.zip',
    vplUrl: 'https://ebible.org/Scriptures/eng-kjv_vpl.zip',
    vplFile: 'eng-kjv_vpl.zip',
    licenseUrl: 'https://ebible.org/kjv/copr.htm',
    // The 66 books plus the Apocrypha printed in the 1611 edition, as eBible.org publishes them
    // (approved 11/12/2026, docs/DECISIONS.md D-13). The Letter of Jeremiah is Baruch 6 here.
    books: [...PROTESTANT_CANON, ...KJV_APOCRYPHA],
    chapterRanges: { ESG: { first: 10, last: 16 } },
    inApp: false,
  },
};

export function getSource(code: string): BibleSource {
  const source = SOURCES[code.toUpperCase() as BibleSource['code']];
  if (!source)
    throw new Error(`Unknown translation ${code}. Use one of: ${Object.keys(SOURCES).join(', ')}`);
  return source;
}
