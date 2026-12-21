import type { IllustrationName } from '@lumen/core';

/** The four welcome screens: copy lives in i18n, each has its own illustration. */
export const WELCOME_PAGES: readonly {
  key: 'read' | 'understand' | 'devotionals' | 'listen';
  artwork: IllustrationName;
  /** The top of the picture is dark: controls over it use light colours. */
  dark?: true;
  illustration: 'none' | 'verseCard' | 'routineCard' | 'waveform';
}[] = [
  { key: 'read', artwork: 'shepherd', illustration: 'none' },
  { key: 'understand', artwork: 'lamp', dark: true, illustration: 'verseCard' },
  { key: 'devotionals', artwork: 'hills', illustration: 'routineCard' },
  { key: 'listen', artwork: 'stars', dark: true, illustration: 'waveform' },
];
