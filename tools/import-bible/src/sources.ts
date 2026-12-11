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
}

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
  },
  KJV: {
    code: 'KJV',
    licenseKey: 'bible.kjv',
    archiveUrl: 'https://ebible.org/Scriptures/eng-kjv_usfm.zip',
    archiveFile: 'eng-kjv_usfm.zip',
    vplUrl: 'https://ebible.org/Scriptures/eng-kjv_vpl.zip',
    vplFile: 'eng-kjv_vpl.zip',
    licenseUrl: 'https://ebible.org/kjv/copr.htm',
    // The eBible KJV archive also contains the 1611 Apocrypha. Phase 0 approved KJV without
    // deuterocanonical books, so only the 66 books are imported (pending confirmation, see docs/DECISIONS.md).
    books: PROTESTANT_CANON,
  },
};

export function getSource(code: string): BibleSource {
  const source = SOURCES[code.toUpperCase() as BibleSource['code']];
  if (!source)
    throw new Error(`Unknown translation ${code}. Use one of: ${Object.keys(SOURCES).join(', ')}`);
  return source;
}
