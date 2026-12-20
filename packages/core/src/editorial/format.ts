import type { BibleReference } from '../bible/reference';

/**
 * Human-written study content: explanations of a passage, book introductions and
 * devotionals. Nothing here is generated: people write Markdown files in `content/`,
 * `tools/editorial` checks them and builds this format, and the app only displays it.
 */
export const EDITORIAL_KINDS = ['explanation', 'introduction', 'devotional'] as const;
export type EditorialKind = (typeof EDITORIAL_KINDS)[number];

/** Only `published` items are built into the app. */
export const EDITORIAL_STATUSES = ['draft', 'in_review', 'published'] as const;
export type EditorialStatus = (typeof EDITORIAL_STATUSES)[number];

/** Themes offered in Study. Each has its own interface string (`study.themes.<key>`). */
export const EDITORIAL_THEMES = ['peace', 'trust', 'forgiveness', 'rest'] as const;
export type EditorialTheme = (typeof EDITORIAL_THEMES)[number];

/** A run of text with optional emphasis: `b` bold, `i` italic. */
export interface InlineRun {
  t: string;
  b?: 1;
  i?: 1;
}

export type EditorialBlock =
  | { type: 'paragraph'; runs: InlineRun[] }
  | { type: 'heading'; text: string }
  /** A quotation, usually Scripture; `cite` is the line written after it ("John 3:16, BSB"). */
  | { type: 'quote'; runs: InlineRun[]; cite?: string }
  | { type: 'list'; items: InlineRun[][] };

export interface EditorialItem {
  /** Stable id, from the file name (`john-3-16-21`). Never changes once published. */
  id: string;
  kind: EditorialKind;
  title: string;
  /** One or two sentences shown in lists. */
  summary: string;
  passage: BibleReference;
  author: string;
  reviewer: string;
  /** ISO date of the review (YYYY-MM-DD). */
  reviewedAt: string;
  /** What the reviewer did: approved the text as it was, or edited it before approving. */
  review: 'approved' | 'edited';
  /** Works consulted, as written by the author. Shown under the text. */
  sources: string[];
  themes: EditorialTheme[];
  /** Devotionals only: the day it is meant for (YYYY-MM-DD). */
  date?: string;
  /** Sample content for development. Never in a production build. */
  demo?: true;
  /** Drafted with AI assistance (D-25). Since D-40 published without a human approval step. */
  aiDrafted?: true;
  /** Still waiting for review (`in_review`): shown in development builds only. */
  pending?: true;
  blocks: EditorialBlock[];
}

export interface EditorialBundle {
  formatVersion: 1;
  /** True when DEMO samples are included: such a bundle must never be released. */
  includesDemo: boolean;
  /** True when drafts waiting for review are included: never released either. */
  includesPending: boolean;
  items: EditorialItem[];
}
