/**
 * Minimal, strict USFM 3 parser for Bible text as published by eBible.org.
 *
 * Goal: extract each verse's text EXACTLY as published. We only remove markup:
 *  - word-level markup (\w word|strong="…"\w*) keeps the word, drops attributes;
 *  - footnotes and cross-references (\f…\f*, \fe…\fe*, \x…\x*) are removed — they are notes, not verse text;
 *  - character styles that carry meaning (\wj words of Jesus, \add translator additions, \nd divine name)
 *    become `spans` over the plain text;
 *  - USFM whitespace (line breaks, indentation) is not significant and is collapsed to single spaces.
 * Unknown markers throw, so a source change can never silently corrupt the text.
 */

/**
 * wj = words of Jesus, add = translator additions (KJV italics), nd = divine name,
 * speaker = a speaker label printed inside the verse (WEB Song of Songs); not Scripture text.
 */
export type SpanStyle = 'wj' | 'add' | 'nd' | 'speaker';

export interface Span {
  start: number;
  end: number;
  style: SpanStyle;
}

export interface ParsedVerse {
  verse: number;
  verseEnd?: number;
  text: string;
  spans: Span[];
  headingBefore?: string;
  paragraphStart: boolean;
  poetryLevel: number;
}

export interface ParsedChapter {
  chapter: number;
  superscription?: string;
  verses: ParsedVerse[];
}

export interface ParsedBook {
  code: string;
  /** Running header name (\h), e.g. "Song of Solomon". */
  name: string;
  /** Short name (\toc2) if present. */
  shortName?: string;
  chapters: ParsedChapter[];
}

/** Markers whose whole content (until the closing marker) is dropped. */
const NOTE_MARKERS = new Set(['f', 'fe', 'x']);
/** Character styles that become spans. */
const SPAN_STYLES: Record<string, SpanStyle> = { wj: 'wj', add: 'add', nd: 'nd' };
/** Character styles whose content is kept as plain text. */
const PLAIN_CHAR_STYLES = new Set([
  'w',
  'qs',
  'it',
  'bk',
  'k',
  'tl',
  'wh',
  'sc',
  'bd',
  'em',
  'qac',
  'sls',
  'pn',
  'png',
  'ord',
  'sig',
  'no',
]);
/** Character styles dropped with their content (alternate/published numbering). */
const DROPPED_CHAR_STYLES = new Set(['va', 'vp', 'ca']);
/** Paragraph markers that start a new prose paragraph. */
const PROSE_PARAGRAPHS = new Set([
  'p',
  'm',
  'pmo',
  'pm',
  'pmc',
  'pmr',
  'pi',
  'pi1',
  'pi2',
  'pi3',
  'mi',
  'pc',
  'pr',
  'cls',
  'li',
  'li1',
  'li2',
  'li3',
  'li4',
  'ph',
  'ph1',
  'ph2',
]);
/** Paragraph markers that continue the current paragraph. */
const CONTINUATION_PARAGRAPHS = new Set(['nb', 'b']);
/** Poetry markers; the trailing digit is the indentation level. */
const POETRY = /^q([1-4])?$|^qr$|^qc$|^qm([1-3])?$/;
/** Headings (editorial, not Scripture). */
const HEADINGS = new Set([
  's',
  's1',
  's2',
  's3',
  's4',
  'ms',
  'ms1',
  'ms2',
  'qa',
  'sp',
  'mr',
  'sr',
  'r',
  'd',
]);
/** Book-level markers we ignore (identification, titles, introductions). */
const IGNORED_LINES = new Set([
  'id',
  'ide',
  'usfm',
  'rem',
  'sts',
  'toc1',
  'toc3',
  'mt',
  'mt1',
  'mt2',
  'mt3',
  'mt4',
  'mte',
  'mte1',
  'imt',
  'imt1',
  'imt2',
  'is',
  'is1',
  'is2',
  'ip',
  'ipi',
  'im',
  'ili',
  'ili1',
  'iot',
  'io1',
  'io2',
  'ie',
  'cl',
  'cp',
  'cd',
]);

type Token =
  | { kind: 'chapter'; number: number }
  | { kind: 'verse'; number: number; end?: number }
  | { kind: 'marker'; name: string; closing: boolean }
  | { kind: 'text'; value: string };

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  // \c 12 | \v 3 | \v 15-16 | \marker | \+marker | \marker* | \+marker*
  const re = /\\c\s+(\d+)\s*|\\v\s+(\d+)(?:-(\d+))?\s?|\\\+?([a-z]+[0-9]*)(\*?)(\s?)/g;
  let last = 0;
  for (const match of source.matchAll(re)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ kind: 'text', value: source.slice(last, index) });
    const [whole, chapter, verse, verseEnd, name, star, space] = match;
    if (chapter !== undefined) {
      tokens.push({ kind: 'chapter', number: Number(chapter) });
      last = index + whole.length;
    } else if (verse !== undefined) {
      tokens.push(
        verseEnd === undefined
          ? { kind: 'verse', number: Number(verse) }
          : { kind: 'verse', number: Number(verse), end: Number(verseEnd) },
      );
      last = index + whole.length;
    } else {
      tokens.push({ kind: 'marker', name: name!, closing: star === '*' });
      // An opening marker consumes one following space (USFM syntax); a closing marker does not.
      last = index + whole.length - (star === '*' ? (space?.length ?? 0) : 0);
    }
  }
  if (last < source.length) tokens.push({ kind: 'text', value: source.slice(last) });
  return tokens;
}

/** Accumulates text with collapsed whitespace and tracks style spans by character offset. */
class TextBuilder {
  text = '';
  spans: Span[] = [];
  private open = new Map<SpanStyle, number>();

  append(value: string): void {
    for (const ch of value) {
      if (/\s/.test(ch)) {
        if (this.text.length > 0 && !this.text.endsWith(' ')) this.text += ' ';
      } else {
        this.text += ch;
      }
    }
  }

  openSpan(style: SpanStyle): void {
    if (!this.open.has(style)) this.open.set(style, this.text.length);
  }

  closeSpan(style: SpanStyle): void {
    const start = this.open.get(style);
    if (start === undefined) return;
    this.open.delete(style);
    this.pushSpan(start, this.text.length, style);
  }

  private pushSpan(start: number, end: number, style: SpanStyle): void {
    const prev = this.spans[this.spans.length - 1];
    if (prev && prev.style === style && prev.end >= start - 1) {
      prev.end = Math.max(prev.end, end);
    } else if (end > start) {
      this.spans.push({ start, end, style });
    }
  }

  finish(): { text: string; spans: Span[] } {
    for (const style of [...this.open.keys()]) this.closeSpan(style);
    const trimmedStart = this.text.length - this.text.trimStart().length;
    const text = this.text.trim();
    const spans = this.spans
      .map((s) => ({
        ...s,
        start: Math.max(0, s.start - trimmedStart),
        end: Math.min(text.length, s.end - trimmedStart),
      }))
      .map((s) => {
        // Spans never start or end on whitespace.
        let { start, end } = s;
        while (start < end && text[start] === ' ') start += 1;
        while (end > start && text[end - 1] === ' ') end -= 1;
        return { ...s, start, end };
      })
      .filter((s) => s.end > s.start);
    return { text, spans };
  }
}

export class UsfmError extends Error {
  constructor(
    message: string,
    readonly book: string,
    readonly location: string,
  ) {
    super(`${book} ${location}: ${message}`);
  }
}

export function parseUsfmBook(source: string): ParsedBook {
  const idMatch = /\\id\s+([0-9A-Z]{3})/.exec(source);
  if (!idMatch) throw new Error('USFM file has no \\id marker');
  const code = idMatch[1]!;
  const name = /\\h\s+([^\r\n\\]+)/.exec(source)?.[1]?.trim() ?? code;
  const shortName = /\\toc2\s+([^\r\n\\]+)/.exec(source)?.[1]?.trim();
  const book: ParsedBook = { code, name, ...(shortName ? { shortName } : {}), chapters: [] };

  let chapter: ParsedChapter | null = null;
  let verse: { data: Omit<ParsedVerse, 'text' | 'spans'>; builder: TextBuilder } | null = null;
  let pendingHeadings: string[] = [];
  let pendingParagraph = false;
  let pendingPoetry = 0;
  // Where plain text currently goes.
  // 'drop' = content deliberately discarded (parallel refs, intros); 'ignore' = no text expected here.
  let mode: 'ignore' | 'drop' | 'heading' | 'superscription' | 'verse' = 'ignore';
  let headingBuffer = '';
  // A speaker label (\sp) seen while a verse is open. If that verse's text continues after it,
  // the label is kept inside the verse at its position, as eBible.org prints it; if the next verse
  // starts first, it stays a heading before that verse.
  let speakerLabel: string | null = null;
  let collectingSpeaker = false;
  let noteDepth = 0;
  let droppedDepth = 0;
  let inAttributes = false;
  const where = () => `${chapter?.chapter ?? 0}:${verse?.data.verse ?? 0}`;

  const flushHeading = () => {
    const text = headingBuffer.replace(/\s+/g, ' ').trim();
    if (text) {
      if (mode === 'superscription') {
        if (!chapter) throw new UsfmError('superscription outside a chapter', code, where());
        chapter.superscription = chapter.superscription
          ? `${chapter.superscription} ${text}`
          : text;
      } else {
        pendingHeadings.push(text);
        if (collectingSpeaker) speakerLabel = text;
      }
    }
    collectingSpeaker = false;
    headingBuffer = '';
  };

  const finishVerse = () => {
    if (!verse || !chapter) return;
    const { text, spans } = verse.builder.finish();
    // A verse whose only content was a note ("omitted by the best authorities") has no text: it is absent.
    if (text.length > 0) chapter.verses.push({ ...verse.data, text, spans });
    verse = null;
  };

  const endLine = () => {
    if (mode === 'heading' || mode === 'superscription') flushHeading();
    // Paragraph/poetry breaks inside a verse continue the same verse.
    mode = verse ? 'verse' : 'ignore';
    if (verse) verse.builder.append(' ');
  };

  for (const token of tokenize(source)) {
    if (token.kind === 'text') {
      if (noteDepth > 0 || droppedDepth > 0 || inAttributes) continue;
      let value = token.value;
      const bar = value.indexOf('|');
      if (bar >= 0) {
        value = value.slice(0, bar);
        inAttributes = true;
      }
      if (mode === 'verse' && verse) {
        if (speakerLabel && value.trim()) {
          const index = pendingHeadings.lastIndexOf(speakerLabel);
          if (index >= 0) pendingHeadings.splice(index, 1);
          verse.builder.append(' ');
          verse.builder.openSpan('speaker');
          verse.builder.append(speakerLabel);
          verse.builder.closeSpan('speaker');
          verse.builder.append(' ');
          speakerLabel = null;
        }
        verse.builder.append(value);
        // Text after a paragraph marker belongs to this verse, so the break is not at the next verse.
        if (value.trim()) pendingParagraph = false;
      } else if (mode === 'heading' || mode === 'superscription') {
        headingBuffer += value;
      } else if (
        value.trim() &&
        mode === 'ignore' &&
        chapter &&
        chapter.verses.length === 0 &&
        !verse
      ) {
        // Prose before verse 1 (e.g. WEB Sirach 51 "A Prayer of Jesus the son of Sirach.") is chapter text.
        const text = value.replace(/\s+/g, ' ').trim();
        chapter.superscription = chapter.superscription
          ? `${chapter.superscription} ${text}`
          : text;
      } else if (value.trim() && mode === 'ignore' && chapter) {
        throw new UsfmError(`text outside a verse: "${value.trim().slice(0, 40)}"`, code, where());
      }
      continue;
    }

    if (token.kind === 'chapter') {
      endLine();
      speakerLabel = null;
      finishVerse();
      chapter = { chapter: token.number, verses: [] };
      book.chapters.push(chapter);
      pendingHeadings = [];
      mode = 'ignore';
      continue;
    }

    if (token.kind === 'verse') {
      if (mode === 'heading' || mode === 'superscription') flushHeading();
      speakerLabel = null;
      finishVerse();
      if (!chapter) throw new UsfmError('verse before any chapter', code, where());
      verse = {
        data: {
          verse: token.number,
          ...(token.end !== undefined ? { verseEnd: token.end } : {}),
          paragraphStart: pendingParagraph,
          poetryLevel: pendingPoetry,
          ...(pendingHeadings.length ? { headingBefore: pendingHeadings.join(' · ') } : {}),
        },
        builder: new TextBuilder(),
      };
      pendingHeadings = [];
      pendingParagraph = false;
      mode = 'verse';
      continue;
    }

    const { name, closing } = token;
    if (noteDepth > 0) {
      if (NOTE_MARKERS.has(name)) noteDepth += closing ? -1 : 1;
      continue;
    }
    if (NOTE_MARKERS.has(name)) {
      if (!closing) noteDepth = 1;
      continue;
    }
    if (DROPPED_CHAR_STYLES.has(name)) {
      droppedDepth = Math.max(0, droppedDepth + (closing ? -1 : 1));
      continue;
    }
    if (closing) {
      inAttributes = false;
      const style = SPAN_STYLES[name];
      if (style && verse && mode === 'verse') verse.builder.closeSpan(style);
      continue;
    }
    const style = SPAN_STYLES[name];
    if (style) {
      if (verse && mode === 'verse') verse.builder.openSpan(style);
      continue;
    }
    if (PLAIN_CHAR_STYLES.has(name)) {
      inAttributes = false;
      continue;
    }

    // Everything below is a line-level (paragraph) marker.
    if (PROSE_PARAGRAPHS.has(name)) {
      endLine();
      pendingParagraph = true;
      pendingPoetry = 0;
      continue;
    }
    if (CONTINUATION_PARAGRAPHS.has(name)) {
      endLine();
      continue;
    }
    const poetry = POETRY.exec(name);
    if (poetry) {
      endLine();
      pendingPoetry = Number(poetry[1] ?? poetry[2] ?? 1);
      continue;
    }
    if (HEADINGS.has(name)) {
      endLine();
      // A heading never closes the verse in progress: WEB puts speaker labels (\sp) mid-verse,
      // and the verse text continues after them. Headings attach to the next verse.
      if (name === 'd' && chapter && chapter.verses.length === 0 && !verse) {
        mode = 'superscription'; // canonical Psalm title before verse 1
      } else if (name === 'r' || name === 'mr' || name === 'sr') {
        mode = 'drop'; // parallel-passage references: editorial, not kept
      } else {
        // Editorial headings; also \d inside a chapter (WEB Psalm 119 acrostic letters).
        mode = 'heading';
        speakerLabel = null;
        collectingSpeaker = name === 'sp' && verse !== null;
      }
      continue;
    }
    if (name === 'h' || name === 'toc2' || IGNORED_LINES.has(name)) {
      endLine();
      finishVerse();
      mode = 'drop';
      continue;
    }
    throw new UsfmError(`unsupported USFM marker \\${name}`, code, where());
  }
  if (mode === 'heading' || mode === 'superscription') flushHeading();
  finishVerse();
  return book;
}
