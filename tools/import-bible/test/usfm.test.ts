import { describe, expect, it } from 'vitest';
import { parseUsfmBook } from '../src/usfm';
import { validateBook } from '../src/validate';
import { computeMappings } from '../src/import';

const book = (body: string, id = 'PSA') =>
  parseUsfmBook(`\\id ${id} - Test\n\\h Psalms\n\\toc2 Psalms\n\\mt1 Psalms\n${body}`);

describe('parseUsfmBook', () => {
  it("keeps words and drops Strong's attributes", () => {
    const b = book(
      '\\c 1\n\\p\n\\v 1 \\w In|strong="G1722"\\w* \\w the|strong="G3588"\\w* beginning.\n',
    );
    expect(b.chapters[0]!.verses[0]).toMatchObject({ verse: 1, text: 'In the beginning.' });
  });

  it('removes footnotes and cross-references entirely', () => {
    const b = book(
      '\\c 1\n\\p\n\\v 1 God\\f + \\fr 1:1 \\ft The Hebrew word is “\\+wh אֱלֹהִ֑ים\\+wh*”.\\f* created\\x - \\xo 1:1 \\xt Jn 1:1\\x* all.\n',
    );
    expect(b.chapters[0]!.verses[0]!.text).toBe('God created all.');
  });

  it('turns words of Jesus, additions and divine name into spans over the plain text', () => {
    const b = book(
      '\\c 1\n\\p\n\\v 1 He said, \\wj \\+w Follow|strong="G1"\\+w* \\+w me|strong="G2"\\+w*.\\wj* The \\nd LORD\\nd* \\add is\\add* good.\n',
    );
    const v = b.chapters[0]!.verses[0]!;
    expect(v.text).toBe('He said, Follow me. The LORD is good.');
    const slice = (s: { start: number; end: number }) => v.text.slice(s.start, s.end);
    expect(v.spans.map((s) => [s.style, slice(s)])).toEqual([
      ['wj', 'Follow me.'],
      ['nd', 'LORD'],
      ['add', 'is'],
    ]);
  });

  it('stores Psalm titles (\\d) as the chapter superscription, not verse text', () => {
    const b = book(
      '\\c 23\n\\d A Psalm of David.\n\\q1\n\\v 1 The LORD is my shepherd;\n\\q2 I shall not want.\n',
    );
    const chapter = b.chapters[0]!;
    expect(chapter.superscription).toBe('A Psalm of David.');
    expect(chapter.verses[0]).toMatchObject({
      text: 'The LORD is my shepherd; I shall not want.',
      poetryLevel: 1,
    });
  });

  it('keeps editorial headings out of the text and drops parallel references', () => {
    const b = book(
      '\\c 1\n\\s1 The Two Paths\n\\r (Matthew 5:3–12)\n\\p\n\\v 1 Blessed is the man.\n',
    );
    expect(b.chapters[0]!.verses[0]).toMatchObject({
      text: 'Blessed is the man.',
      headingBefore: 'The Two Paths',
      paragraphStart: true,
    });
  });

  it('keeps a mid-verse speaker label in place, marked as a speaker span (WEB Song of Songs)', () => {
    const b = book(
      '\\c 1\n\\q1\n\\v 4 Take me away.\n\\sp Friends\n\\q1 We will be glad.\n\\q1\n\\v 5 I am dark.\n',
      'SNG',
    );
    const [v4, v5] = b.chapters[0]!.verses;
    expect(v4!.text).toBe('Take me away. Friends We will be glad.');
    expect(v4!.spans).toEqual([{ start: 14, end: 21, style: 'speaker' }]);
    expect(v5!.headingBefore).toBeUndefined();
  });

  it('keeps a speaker label between verses as the heading of the next verse', () => {
    const b = book(
      '\\c 1\n\\q1\n\\v 4 Take me away.\n\\sp Beloved\n\\q1\n\\v 5 I am dark.\n',
      'SNG',
    );
    const [v4, v5] = b.chapters[0]!.verses;
    expect(v4).toMatchObject({ text: 'Take me away.', spans: [] });
    expect(v5).toMatchObject({ text: 'I am dark.', headingBefore: 'Beloved' });
  });

  it('marks paragraph starts only when the paragraph begins at the verse', () => {
    const b = book(
      '\\c 1\n\\p\n\\v 1 One.\n\\p Still one.\n\\v 2 Two.\n\\p\n\\v 3 Three.\n',
      'GEN',
    );
    expect(b.chapters[0]!.verses.map((v) => [v.verse, v.paragraphStart, v.text])).toEqual([
      [1, true, 'One. Still one.'],
      [2, false, 'Two.'],
      [3, true, 'Three.'],
    ]);
  });

  it('supports verse bridges and drops verses whose only content is a note', () => {
    const b = book(
      '\\c 1\n\\p\n\\v 1 One.\n\\v 2-3 Two and three.\n\\v 4 \\f + \\ft Omitted by the best authorities.\\f*\n\\v 5 Five.\n',
      'SIR',
    );
    expect(b.chapters[0]!.verses.map((v) => [v.verse, v.verseEnd, v.text])).toEqual([
      [1, undefined, 'One.'],
      [2, 3, 'Two and three.'],
      [5, undefined, 'Five.'],
    ]);
  });

  it('keeps punctuation, quotes and symbols exactly', () => {
    const text = '“Let there be light,” and there was light—¶ isn’t it? (Selah.)';
    expect(book(`\\c 1\n\\p\n\\v 1 ${text}\n`, 'GEN').chapters[0]!.verses[0]!.text).toBe(text);
  });

  it('rejects unknown markers instead of guessing', () => {
    expect(() => book('\\c 1\n\\p\n\\v 1 Text \\zzz odd.\n')).toThrow(/unsupported USFM marker/);
  });

  it('accepts chapter labels and blank lines between chapters', () => {
    expect(() =>
      book('\\c 1\n\\p\n\\v 1 One.\n\\c 2\n\\p\n\\v 1 Two.\n\\b\n\\cl x\n'),
    ).not.toThrow();
  });
});

describe('validateBook', () => {
  it('flags wrong chapter counts and leftover markup', () => {
    const issues = validateBook({
      code: 'RUT',
      name: 'Ruth',
      chapters: [
        {
          chapter: 1,
          verses: [
            { verse: 1, text: 'a |strong="H1"', spans: [], paragraphStart: false, poetryLevel: 0 },
          ],
        },
      ],
    });
    expect(issues.filter((i) => i.level === 'error').map((i) => i.message)).toEqual([
      'RUT: 1 chapters, expected 4',
      'RUT 1:1: leftover markup in text',
    ]);
  });

  it('accepts an edition-specific chapter range (KJV Rest of Esther 10–16)', () => {
    const chapter = (n: number) => ({
      chapter: n,
      verses: [{ verse: 1, text: 'x', spans: [], paragraphStart: false, poetryLevel: 0 }],
    });
    const esg = {
      code: 'ESG',
      name: 'Esther (Greek)',
      chapters: [10, 11, 12, 13, 14, 15, 16].map(chapter),
    };
    expect(validateBook(esg, { first: 10, last: 16 }).filter((i) => i.level === 'error')).toEqual(
      [],
    );
    expect(validateBook(esg).some((i) => i.level === 'error')).toBe(true);
  });
});

describe('computeMappings', () => {
  const v = (verse: number) => ({
    verse,
    text: 'x',
    spans: [],
    paragraphStart: false,
    poetryLevel: 0,
  });
  it('lists verses absent from or extra to the KJV numbering', () => {
    const kjv = [
      { code: 'MAT', name: 'Matthew', chapters: [{ chapter: 17, verses: [v(20), v(21), v(22)] }] },
    ];
    const bsb = [
      { code: 'MAT', name: 'Matthew', chapters: [{ chapter: 17, verses: [v(20), v(22), v(23)] }] },
    ];
    expect(computeMappings(bsb, kjv)).toEqual([
      { book: 'MAT', chapter: 17, verse: 21, type: 'absent' },
      { book: 'MAT', chapter: 17, verse: 23, type: 'extra' },
    ]);
  });
});
