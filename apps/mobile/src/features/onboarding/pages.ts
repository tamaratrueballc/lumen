import type { ArtworkVariant } from '@/components/Artwork';

/** The four welcome screens: copy lives in i18n, each has its own illustration. */
export const WELCOME_PAGES: readonly {
  key: 'read' | 'understand' | 'devotionals' | 'listen';
  artwork: ArtworkVariant;
  illustration: 'none' | 'verseCard' | 'routineCard' | 'waveform';
}[] = [
  { key: 'read', artwork: 'dawn', illustration: 'none' },
  { key: 'understand', artwork: 'sand', illustration: 'verseCard' },
  { key: 'devotionals', artwork: 'sand', illustration: 'routineCard' },
  { key: 'listen', artwork: 'forest', illustration: 'waveform' },
];
