import { ILLUSTRATIONS, type IllustrationName } from './illustrations';
import type { LyricCue } from './cues';
import { z } from 'zod';
import { parseReference, type BibleReference } from '../bible/reference';
import { parseFrontMatter } from '../editorial/markdown';

/**
 * Worship music rooted in the Psalms. A person describes each recording in a small file
 * in `content/music/` (title, the psalm it sings, who holds its rights, lyrics), the
 * audio sits beside it, and `tools/editorial` builds the list the app plays.
 *
 * No recording reaches a store build until a person has checked who holds its rights and
 * that the app may play it (`licence: verified`).
 */

export const MUSIC_LICENCES = ['unverified', 'verified'] as const;
export type MusicLicence = (typeof MUSIC_LICENCES)[number];

/** A part of the lyrics: an optional label ("Chorus") and its lines. */
export interface LyricSection {
  label?: string;
  lines: string[];
}

export interface MusicTrack {
  /** Stable id, from the file name. */
  id: string;
  title: string;
  artist: string;
  /** The psalm (or verses) the song sings. */
  passage: BibleReference;
  /** File name in `content/music/audio/` (and `apps/mobile/assets/music/`). */
  audio: string;
  /** Length in seconds, as written in the file. */
  duration: number;
  lyrics: LyricSection[];
  /** A sample for testing the player: never in a store build. */
  demo?: true;
  /** Rights not yet checked by a person: never in a store build. */
  unverified?: true;
  /**
   * Uploaded from the admin panel (D-28): the audio comes from the server through a
   * short-lived link and is then kept inside the app. `audio` is the stored file name.
   */
  remote?: true;
  /** Every passage the song sings, when there is more than one (`passage` is the first). */
  passages?: BibleReference[];
  /** Plays for everyone, also without a subscription (D-30). */
  freeSample?: true;
  /** When each lyric line starts and the verse it sings (D-33). */
  cues?: LyricCue[];
  /** The cover chosen in the admin panel (D-43); see songIllustration. */
  illustration?: IllustrationName;
}

export interface MusicBundle {
  formatVersion: 1;
  includesDemo: boolean;
  includesUnverified: boolean;
  tracks: MusicTrack[];
}

export type ParsedTrack =
  { ok: true; track: MusicTrack; status: 'draft' | 'published' } | { ok: false; errors: string[] };

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const AUDIO_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(m4a|mp3|aac)$/;
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date written YYYY-MM-DD');

const metaSchema = z
  .object({
    title: z.string().min(2).max(120),
    artist: z.string().min(2).max(80),
    passage: z.string(),
    audio: z
      .string()
      .regex(AUDIO_PATTERN, 'must be a lower-case file name ending .m4a, .mp3 or .aac'),
    duration: z.string().regex(/^\d{1,2}:[0-5]\d$/, 'must be written m:ss, e.g. 4:05'),
    status: z.enum(['draft', 'published']),
    /** Who holds the rights to the recording and the words. */
    rights_holder: z.string().min(2),
    /** Where the right to play it in the app comes from: plan, contract, licence… */
    licence_source: z.string().min(10),
    licence: z.enum(MUSIC_LICENCES),
    licence_verified_by: z.string().min(2).optional(),
    licence_verified_at: isoDate.optional(),
    demo: z.literal('true').optional(),
    illustration: z.enum(ILLUSTRATIONS).optional(),
  })
  .strict();

/** Seconds from "m:ss". */
export function parseDuration(text: string): number {
  const [m, s] = text.split(':').map(Number);
  return m! * 60 + s!;
}

/** "m:ss" from seconds (rounded down). */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * Lyrics: plain lines, a blank line between sections, and an optional `[Label]` line
 * at the top of a section. No other markup.
 */
export function parseLyrics(body: string): { sections: LyricSection[]; errors: string[] } {
  const sections: LyricSection[] = [];
  const errors: string[] = [];
  for (const chunk of body.trim().split(/\n\s*\n/)) {
    const lines = chunk
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) continue;
    const label = /^\[([^\]]{1,40})\]$/.exec(lines[0]!);
    const rest = label ? lines.slice(1) : lines;
    for (const l of rest) {
      if (/^\[.*\]$/.test(l)) errors.push(`"${l}" must start its own section (blank line above)`);
      if (/<\/?[a-z][^>]*>/i.test(l)) errors.push('HTML is not allowed in lyrics');
    }
    if (!rest.length) {
      errors.push(`section "${lines[0]}" has no lines`);
      continue;
    }
    sections.push({ ...(label ? { label: label[1]!.trim() } : {}), lines: rest });
  }
  return { sections, errors };
}

/** One music file → a track, with every problem it has. */
export function parseMusicFile(id: string, source: string): ParsedTrack {
  const errors: string[] = [];
  if (!ID_PATTERN.test(id)) errors.push(`file name "${id}" must be lower-case words joined by -`);
  const fm = parseFrontMatter(source);
  if (!fm.ok) return { ok: false, errors: [...errors, fm.error] };
  const parsed = metaSchema.safeParse(fm.meta);
  if (!parsed.success)
    return {
      ok: false,
      errors: [
        ...errors,
        ...parsed.error.issues.map((i) => `${i.path.join('.') || 'front matter'}: ${i.message}`),
      ],
    };
  const meta = parsed.data;
  const ref = parseReference(meta.passage);
  if (!ref.ok) errors.push(`passage "${meta.passage}" is not a valid reference (${ref.error})`);
  if (meta.licence === 'verified' && (!meta.licence_verified_by || !meta.licence_verified_at))
    errors.push('licence: verified needs licence_verified_by and licence_verified_at');
  if (meta.demo && !meta.title.startsWith('DEMO'))
    errors.push('the title of a DEMO sample must start with "DEMO"');
  const lyrics = parseLyrics(fm.body);
  errors.push(...lyrics.errors);
  if (errors.length || !ref.ok) return { ok: false, errors };
  return {
    ok: true,
    status: meta.status,
    track: {
      id,
      title: meta.title,
      artist: meta.artist,
      passage: ref.reference,
      audio: meta.audio,
      duration: parseDuration(meta.duration),
      lyrics: lyrics.sections,
      ...(meta.demo ? { demo: true as const } : {}),
      ...(meta.licence !== 'verified' ? { unverified: true as const } : {}),
      ...(meta.illustration ? { illustration: meta.illustration } : {}),
    },
  };
}
