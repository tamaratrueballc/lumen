import { unzipSync } from 'fflate';
import type { ParsedBook } from './usfm';

/** eBible.org VPL files use a few book codes that differ from USFM. */
const VPL_TO_USFM: Record<string, string> = {
  '1JO': '1JN',
  '2JO': '2JN',
  '3JO': '3JN',
  '4ES': '2ES',
  DNG: 'DAG',
  EZE: 'EZK',
  JAM: 'JAS',
  JOE: 'JOL',
  JOH: 'JHN',
  MAR: 'MRK',
  NAH: 'NAM',
  PHI: 'PHP',
  PRA: 'S3Y',
  PRM: 'MAN',
  PSX: 'PS2',
  SOL: 'SNG',
};

export interface CrossCheckResult {
  identical: number;
  different: { ref: string; ours: string; theirs: string }[];
  missingFromReference: string[];
}

export function readVpl(archive: Uint8Array): Map<string, string> {
  const files = unzipSync(archive, { filter: (f) => f.name.endsWith('_vpl.txt') });
  const text = new TextDecoder('utf-8').decode(Object.values(files)[0] ?? new Uint8Array());
  const map = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const m = /^([0-9A-Z]{3}) (\d+):(\d+)(?:-\d+)? (.*)$/.exec(
      line.replace(/^\uFEFF/, '').trimEnd(),
    );
    if (m) map.set(`${VPL_TO_USFM[m[1]!] ?? m[1]} ${m[2]}:${m[3]}`, m[4]!);
  }
  return map;
}

/**
 * Compares our parsed text with eBible.org's own plain-text export of the same edition.
 * Ignored on purpose (presentation only): whitespace, KJV italic brackets, Psalm titles that the
 * VPL prepends to verse 1, and editorial headings the VPL appends to the previous verse.
 * Any difference in letters or punctuation is reported.
 */
export function crossCheck(books: ParsedBook[], vpl: Map<string, string>): CrossCheckResult {
  const strip = (s: string) => s.replace(/\s+/g, '').replace(/[[\]]/g, '');
  const result: CrossCheckResult = { identical: 0, different: [], missingFromReference: [] };
  for (const book of books) {
    for (const chapter of book.chapters) {
      chapter.verses.forEach((v, i) => {
        const ref = `${book.code} ${chapter.chapter}:${v.verse}`;
        const theirs = vpl.get(ref);
        if (theirs === undefined) {
          result.missingFromReference.push(ref);
          return;
        }
        const next = chapter.verses[i + 1];
        const candidates = [v.text];
        if (i === 0 && chapter.superscription)
          candidates.push(`${chapter.superscription} ${v.text}`);
        if (next?.headingBefore) candidates.push(`${v.text} ${next.headingBefore}`);
        if (candidates.some((c) => strip(c) === strip(theirs))) result.identical += 1;
        else result.different.push({ ref, ours: v.text, theirs });
      });
    }
  }
  return result;
}
