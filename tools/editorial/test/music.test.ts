import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../src/collect';
import { buildMusicBundle, collectMusic } from '../src/music';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const TONE = join(ROOT, 'content/demo/music/audio/demo-test-tone.mp3');

const track = (extra: Record<string, string> = {}) =>
  `---\n${Object.entries({
    title: 'Song of Rest',
    artist: 'Echoes of the Psalms',
    passage: 'Psalm 23',
    audio: 'song-of-rest.m4a',
    duration: '0:36',
    status: 'published',
    rights_holder: 'Echoes of the Psalms',
    licence_source: 'Own recording; plan terms to be checked',
    licence: 'unverified',
    ...extra,
  })
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n')}\n---\n[Chorus]\nThe Lord is my shepherd\n`;

function tree(files: Record<string, string>, audio: string[] = []) {
  const dir = mkdtempSync(join(tmpdir(), 'lumen-music-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  for (const path of audio) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    copyFileSync(TONE, join(dir, path));
  }
  return dir;
}

describe('music', () => {
  it('keeps unverified recordings and DEMO samples out of production', () => {
    const dir = tree(
      {
        'music/song-of-rest.md': track(),
        'music/verified-song.md': track({
          title: 'Verified Song',
          audio: 'verified-song.m4a',
          licence: 'verified',
          licence_verified_by: 'Paul',
          licence_verified_at: '2026-12-12',
        }),
        'demo/music/demo-x.md': track({ title: 'DEMO x', audio: 'demo-x.m4a', demo: 'true' }),
      },
      [
        'music/audio/song-of-rest.m4a',
        'music/audio/verified-song.m4a',
        'demo/music/audio/demo-x.m4a',
      ],
    );
    const results = collectMusic(dir);
    expect(results.flatMap((r) => r.errors)).toEqual([]);
    const dev = buildMusicBundle(results, { production: false });
    const prod = buildMusicBundle(results, { production: true });
    expect(dev.ok && dev.bundle.tracks.map((t) => t.id)).toEqual([
      'demo-x',
      'song-of-rest',
      'verified-song',
    ]);
    expect(dev.ok && dev.bundle.includesUnverified && dev.bundle.includesDemo).toBe(true);
    expect(prod.ok && prod.bundle.tracks.map((t) => t.id)).toEqual(['verified-song']);
    expect(prod.ok && [...prod.audio.keys()]).toEqual(['verified-song.m4a']);
    // Music files are not study content.
    expect(collect(dir, join(ROOT, 'apps/mobile/assets/bible'))).toEqual([]);
  });

  it('checks the audio file, its length, the DEMO folder and duplicates', () => {
    const dir = tree(
      {
        'music/a.md': track({ audio: 'missing.m4a' }),
        'music/b.md': track({ audio: 'b.m4a', duration: '3:00' }),
        'music/c.md': track({ audio: 'c.m4a', demo: 'true', title: 'DEMO c' }),
        'demo/music/d.md': track({ audio: 'd.m4a' }),
      },
      ['music/audio/b.m4a', 'music/audio/c.m4a', 'demo/music/audio/d.m4a'],
    );
    const errors = collectMusic(dir).map((r) => r.errors.join(' | '));
    expect(errors[0]).toMatch(/must say demo: true/);
    expect(errors[1]).toMatch(/not found/);
    expect(errors[2]).toMatch(/audio lasts 36 s/);
    expect(errors[3]).toMatch(/only allowed in content\/demo/);
    expect(buildMusicBundle(collectMusic(dir), { production: false }).ok).toBe(false);
  });

  it('the music in the app is exactly what content/ builds', () => {
    const built = buildMusicBundle(collectMusic(join(ROOT, 'content')), { production: false });
    const shipped = JSON.parse(
      readFileSync(join(ROOT, 'apps/mobile/assets/content/music.json'), 'utf8'),
    ) as unknown;
    expect(built.ok && built.bundle).toEqual(shipped);
  });
});
