import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  cueFromRow,
  lyricLines,
  parseCueVerse,
  parseLyrics,
  rowFromCue,
  validCues,
  type LyricCue,
} from '@lumen/core';
import { radii, spacing } from '@lumen/ui-tokens';
import { cuesOf, listenUrl, saveCues, type Song, type SongPassage } from './api';
import { formatCueTime } from './rules';
import { Button, Card, Field, Text, colors } from './ui';

interface LineState {
  text: string;
  at: number | null;
  verse: string;
}

/**
 * Synced lyrics (D-33): listen to the song and press «Mark» as each line starts; optionally
 * write the verse each line sings. Works on the saved lyrics.
 */
export function SyncLyrics({ song, passages }: { song: Song; passages: SongPassage[] }) {
  const { t } = useTranslation();
  const sections = parseLyrics(song.lyrics).sections;
  const context = passages[0]
    ? { book: passages[0].book_code, chapter: passages[0].start_chapter }
    : { book: 'PSA', chapter: 1 };
  const [lines, setLines] = useState<LineState[] | null>(null);
  const [stale, setStale] = useState(0);
  const [next, setNext] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let live = true;
    const all = lyricLines(parseLyrics(song.lyrics).sections);
    cuesOf(song.id)
      .then((rows) => {
        if (!live) return;
        const saved = rows.map(cueFromRow);
        const valid = validCues(saved, parseLyrics(song.lyrics).sections);
        const byLine = new Map(valid.map((c) => [c.line, c]));
        setStale(saved.length - valid.length);
        setLines(
          all.map((text, i) => {
            const cue = byLine.get(i);
            const v = cue?.verse;
            return { text, at: cue?.at ?? null, verse: v ? `${v.chapter}:${v.verse}` : '' };
          }),
        );
        const firstFree = all.findIndex((_, i) => !byLine.has(i));
        setNext(firstFree === -1 ? 0 : firstFree);
      })
      .catch(() => live && setMessage({ tone: 'error', text: t('admin.syncLoadFailed') }));
    return () => {
      live = false;
      audio.current?.pause();
    };
  }, [song.id, song.lyrics, t]);

  const load = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const el = new Audio(await listenUrl(song.id));
      el.ontimeupdate = () => setTime(el.currentTime);
      el.onplay = () => setPlaying(true);
      el.onpause = () => setPlaying(false);
      audio.current = el;
      setLoaded(true);
      await el.play();
    } catch {
      setMessage({ tone: 'error', text: t('admin.syncAudioFailed') });
    } finally {
      setBusy(false);
    }
  };

  const mark = () => {
    if (!lines || !audio.current) return;
    const at = audio.current.currentTime;
    setLines(lines.map((l, i) => (i === next ? { ...l, at } : l)));
    setNext(Math.min(next + 1, lines.length - 1));
  };

  const save = async () => {
    if (!lines) return;
    const cues: LyricCue[] = [];
    for (const [i, l] of lines.entries()) {
      if (l.at === null) continue;
      const verse = parseCueVerse(l.verse, context);
      if (verse === null) {
        setMessage({
          tone: 'error',
          text: t('admin.syncVerseInvalid', { line: l.text, verse: l.verse }),
        });
        return;
      }
      cues.push({ at: l.at, line: i, text: l.text, ...(verse === 'none' ? {} : { verse }) });
    }
    setBusy(true);
    try {
      await saveCues(song.id, cues.map(rowFromCue));
      setStale(0);
      setMessage({ tone: 'success', text: t('admin.syncSaved', { count: cues.length }) });
    } catch {
      setMessage({ tone: 'error', text: t('admin.saveFailed') });
    } finally {
      setBusy(false);
    }
  };

  if (!sections.length) return null;

  return (
    <Card title={t('admin.syncTitle')}>
      <Text tone="secondary">{t('admin.syncIntro')}</Text>
      {stale > 0 ? <Text tone="error">{t('admin.syncStale', { count: stale })}</Text> : null}
      {!loaded ? (
        <Button label={t('admin.syncListen')} onPress={() => void load()} disabled={busy} />
      ) : (
        <View
          style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap', alignItems: 'center' }}
        >
          <Button
            label={playing ? t('admin.syncPause') : t('admin.syncPlay')}
            variant="secondary"
            onPress={() => (playing ? audio.current?.pause() : void audio.current?.play())}
          />
          <Button
            label={t('admin.syncBack')}
            variant="secondary"
            onPress={() => {
              if (audio.current)
                audio.current.currentTime = Math.max(0, audio.current.currentTime - 5);
            }}
          />
          <Text bold>{formatCueTime(time)}</Text>
        </View>
      )}
      {lines && loaded ? (
        <Button label={t('admin.syncMark', { line: lines[next]?.text ?? '' })} onPress={mark} />
      ) : null}
      {lines?.map((l, i) => (
        <View
          key={i}
          style={{
            gap: spacing.xxs,
            padding: spacing.sm,
            borderRadius: radii.control,
            borderWidth: i === next ? 2 : 1,
            borderColor: i === next ? colors.primary : colors.border,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('admin.syncSelectLine', { line: l.text })}
            onPress={() => setNext(i)}
            style={{ minHeight: 40, justifyContent: 'center' }}
          >
            <Text bold={i === next}>
              {t('admin.syncLine', {
                time: l.at === null ? '—' : formatCueTime(l.at),
                line: l.text,
              })}
            </Text>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' }}>
            <Field
              label={t('admin.syncVerse')}
              value={l.verse}
              onChange={(verse) => setLines(lines.map((x, j) => (j === i ? { ...x, verse } : x)))}
            />
            {l.at !== null ? (
              <Button
                label={t('admin.syncClear')}
                variant="secondary"
                onPress={() => setLines(lines.map((x, j) => (j === i ? { ...x, at: null } : x)))}
              />
            ) : null}
          </View>
        </View>
      ))}
      <Text tone="secondary" size={14}>
        {t('admin.syncVerseHint')}
      </Text>
      {message ? <Text tone={message.tone}>{message.text}</Text> : null}
      <Button label={t('admin.syncSave')} onPress={() => void save()} disabled={busy || !lines} />
    </Card>
  );
}
