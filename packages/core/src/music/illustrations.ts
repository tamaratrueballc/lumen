import type { BibleReference } from '../bible/reference';

/**
 * Watercolour illustrations drawn for LUMEN (D-43): the sources are in
 * `content/illustrations/`, and the app ships them as images. A song may name one; when it
 * does not, one is chosen from the psalm it sings, or else from its id.
 */
export const ILLUSTRATIONS = [
  'shepherd',
  'lamp',
  'tree',
  'hills',
  'waters',
  'stars',
  'harp',
  'rock',
] as const;

export type IllustrationName = (typeof ILLUSTRATIONS)[number];

export function isIllustration(value: unknown): value is IllustrationName {
  return typeof value === 'string' && (ILLUSTRATIONS as readonly string[]).includes(value);
}

/** Psalms whose words one of the illustrations pictures. */
const BY_PSALM: Record<number, IllustrationName> = {
  1: 'tree',
  8: 'stars',
  18: 'rock',
  19: 'stars',
  23: 'shepherd',
  42: 'waters',
  46: 'waters',
  62: 'rock',
  80: 'shepherd',
  92: 'harp',
  95: 'rock',
  100: 'shepherd',
  119: 'lamp',
  121: 'hills',
  125: 'hills',
  147: 'stars',
  148: 'stars',
  150: 'harp',
};

/** The same illustration every time for the same text. */
export function illustrationFor(seed: string): IllustrationName {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return ILLUSTRATIONS[h % ILLUSTRATIONS.length]!;
}

export function illustrationForPassage(
  passage: BibleReference | undefined,
): IllustrationName | null {
  if (!passage || passage.book !== 'PSA') return null;
  return BY_PSALM[passage.startChapter] ?? null;
}

/** The illustration a song shows: its own, else its psalm's, else one from its id. */
export function songIllustration(track: {
  id: string;
  illustration?: IllustrationName;
  passage?: BibleReference;
}): IllustrationName {
  return track.illustration ?? illustrationForPassage(track.passage) ?? illustrationFor(track.id);
}
