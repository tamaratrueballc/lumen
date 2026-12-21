import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  BOOKS,
  formatDuration,
  formatReference,
  passageFromForm,
  passageFromRow,
  type PassageFormError,
} from '@lumen/core';
import { radii, spacing } from '@lumen/ui-tokens';
import {
  addPassage,
  createSong,
  deleteSong,
  listSongs,
  passagesOf,
  removePassage,
  StorageNotReady,
  updateSong,
  uploadAudio,
  type Song,
  type SongPassage,
} from './api';
import {
  DEFAULT_ARTIST,
  DEFAULT_LICENCE_SOURCE,
  lyricsProblem,
  missingForPublish,
  today,
} from './rules';
import { SongCover } from './SongCover';
import { SyncLyrics } from './SyncLyrics';
import { Button, Card, Checkbox, Field, Text, colors } from './ui';

type Notice = { tone: 'success' | 'error'; text: string } | null;

export function SongEditor({
  songId,
  onClose,
  onCreated,
}: {
  songId: string | null;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [song, setSong] = useState<Song | null>(null);
  const [passages, setPassages] = useState<SongPassage[]>([]);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState(DEFAULT_ARTIST);
  const [lyrics, setLyrics] = useState('');
  const [rightsHolder, setRightsHolder] = useState(DEFAULT_ARTIST);
  const [licenceSource, setLicenceSource] = useState(DEFAULT_LICENCE_SOURCE);
  const [confirmed, setConfirmed] = useState(false);
  const [verifiedBy, setVerifiedBy] = useState('Paul');
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [book, setBook] = useState('PSA');
  const [chapter, setChapter] = useState('');
  const [fromVerse, setFromVerse] = useState('');
  const [toVerse, setToVerse] = useState('');
  const [passageError, setPassageError] = useState<PassageFormError | null>(null);

  useEffect(() => {
    if (!songId) return;
    let live = true;
    void Promise.all([listSongs(), passagesOf(songId)]).then(([all, rows]) => {
      const s = all.find((x) => x.id === songId);
      if (!live || !s) return;
      setSong(s);
      setTitle(s.title);
      setArtist(s.artist);
      setLyrics(s.lyrics);
      setRightsHolder(s.rights_holder);
      setLicenceSource(s.licence_source);
      setConfirmed(s.licence === 'verified');
      if (s.licence_verified_by) setVerifiedBy(s.licence_verified_by);
      setPassages(rows);
    });
    return () => {
      live = false;
    };
  }, [songId]);

  const run = async (work: () => Promise<void>, ok?: string) => {
    setBusy(true);
    setNotice(null);
    try {
      await work();
      if (ok) setNotice({ tone: 'success', text: ok });
    } catch (e) {
      setNotice({
        tone: 'error',
        text: e instanceof StorageNotReady ? t('admin.storageNotReady') : t('admin.saveFailed'),
      });
    } finally {
      setBusy(false);
    }
  };

  const problem = lyricsProblem(lyrics);
  const fields = {
    title: title.trim(),
    artist: artist.trim(),
    lyrics: lyrics.trim(),
    rights_holder: rightsHolder.trim(),
    licence_source: licenceSource.trim(),
  };
  const licence = confirmed
    ? {
        licence: 'verified' as const,
        licence_verified_by: verifiedBy.trim() || 'Paul',
        licence_verified_at: song?.licence_verified_at ?? today(),
      }
    : { licence: 'unverified' as const, licence_verified_by: null, licence_verified_at: null };

  const save = () =>
    run(async () => {
      if (problem) throw new Error('lyrics');
      if (!song) {
        const created = await createSong(fields);
        onCreated(created.id);
        setSong(created);
      } else {
        setSong(
          await updateSong(song.id, { ...fields, ...(song.status === 'draft' ? licence : {}) }),
        );
      }
    }, t('admin.saved'));

  const add = () => {
    if (!song) return;
    const r = passageFromForm({
      book,
      chapter: Number(chapter),
      fromVerse: fromVerse ? Number(fromVerse) : null,
      toVerse: toVerse ? Number(toVerse) : null,
    });
    if (!r.ok) {
      setPassageError(r.error);
      return;
    }
    setPassageError(null);
    void run(async () => {
      await addPassage(song.id, r.reference);
      setPassages(await passagesOf(song.id));
      setChapter('');
      setFromVerse('');
      setToVerse('');
    });
  };

  const missing = song
    ? missingForPublish(
        { ...song, licence: confirmed ? 'verified' : 'unverified' },
        passages.length,
      )
    : (['audio', 'passage', 'licence'] as const);

  return (
    <View style={{ gap: spacing.md }}>
      <Button label={t('admin.back')} variant="secondary" onPress={onClose} />
      {notice ? <Text tone={notice.tone}>{notice.text}</Text> : null}

      <Card title={song ? song.title : t('admin.newSong')}>
        <Field label={t('admin.songTitle')} value={title} onChange={setTitle} />
        <Field label={t('admin.artist')} value={artist} onChange={setArtist} />
        <Field
          label={t('admin.lyrics')}
          value={lyrics}
          onChange={setLyrics}
          multiline
          hint={t('admin.lyricsHint')}
        />
        {problem ? <Text tone="error">{t('admin.lyricsInvalid', { problem })}</Text> : null}
      </Card>

      <Card title={t('admin.licenceTitle')}>
        <Field label={t('admin.rightsHolder')} value={rightsHolder} onChange={setRightsHolder} />
        <Field label={t('admin.licenceSource')} value={licenceSource} onChange={setLicenceSource} />
        <Checkbox
          label={t('admin.licenceConfirm')}
          checked={confirmed}
          onChange={setConfirmed}
          disabled={song?.status === 'published'}
        />
        {confirmed ? (
          <Field label={t('admin.verifiedBy')} value={verifiedBy} onChange={setVerifiedBy} />
        ) : null}
      </Card>

      <Button
        label={t('admin.save')}
        onPress={() => void save()}
        disabled={busy || !fields.title}
      />

      <Card title={t('admin.passagesTitle')}>
        <Text tone="secondary">{t('admin.passagesHint')}</Text>
        {!song ? (
          <Text tone="secondary">{t('admin.saveFirst')}</Text>
        ) : (
          <>
            {passages.length === 0 ? <Text tone="secondary">{t('admin.noPassages')}</Text> : null}
            {passages.map((p) => (
              <View
                key={p.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.sm,
                }}
              >
                <Text bold>{formatReference(passageFromRow(p))}</Text>
                <Button
                  label={t('admin.removePassage')}
                  variant="secondary"
                  disabled={busy || (song.status === 'published' && passages.length === 1)}
                  onPress={() =>
                    void run(async () => {
                      await removePassage(p.id);
                      setPassages(await passagesOf(song.id));
                    })
                  }
                />
              </View>
            ))}
            <View style={{ gap: spacing.xxs }}>
              <Text bold size={15}>
                {t('admin.book')}
              </Text>
              <select
                aria-label={t('admin.book')}
                value={book}
                onChange={(e) => setBook(e.target.value)}
                style={{
                  minHeight: 48,
                  padding: spacing.sm,
                  borderRadius: radii.control,
                  border: `1px solid ${colors.border}`,
                  fontSize: 17,
                  color: colors.textPrimary,
                  background: colors.surface,
                }}
              >
                {BOOKS.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.name}
                  </option>
                ))}
              </select>
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
              <Field
                label={t('admin.chapter')}
                value={chapter}
                onChange={setChapter}
                type="number"
              />
              <Field
                label={t('admin.fromVerse')}
                value={fromVerse}
                onChange={setFromVerse}
                type="number"
              />
              <Field
                label={t('admin.toVerse')}
                value={toVerse}
                onChange={setToVerse}
                type="number"
              />
            </View>
            {passageError ? (
              <Text tone="error">{t(`admin.passageError.${passageError}`)}</Text>
            ) : null}
            <Button
              label={t('admin.addPassage')}
              variant="secondary"
              onPress={add}
              disabled={busy || !chapter}
            />
          </>
        )}
      </Card>

      <Card title={t('admin.audioTitle')}>
        {!song ? (
          <Text tone="secondary">{t('admin.saveFirst')}</Text>
        ) : (
          <>
            {song.audio_key && song.duration_seconds ? (
              <Text tone="success">
                {t('admin.uploaded', {
                  file: song.audio_key.split('/').pop() ?? '',
                  duration: formatDuration(song.duration_seconds),
                })}
              </Text>
            ) : null}
            <Text bold size={15}>
              {t('admin.chooseFile')}
            </Text>
            <input
              type="file"
              aria-label={t('admin.chooseFile')}
              accept="audio/mpeg,audio/mp4,audio/aac,.mp3,.m4a,.aac"
              disabled={busy || song.status === 'published'}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void run(async () => {
                  setProgress(0);
                  try {
                    setSong(await uploadAudio(song, file, setProgress));
                  } finally {
                    setProgress(null);
                  }
                });
              }}
              style={{ fontSize: 17 }}
            />
            {progress !== null ? (
              <Text tone="secondary">{t('admin.uploading', { percent: progress })}</Text>
            ) : null}
          </>
        )}
      </Card>

      {song?.audio_key && song.lyrics ? <SyncLyrics song={song} passages={passages} /> : null}

      {song ? (
        <SongCover
          song={song}
          passages={passages}
          disabled={busy}
          onChange={(illustration) =>
            void run(async () => setSong(await updateSong(song.id, { illustration })))
          }
        />
      ) : null}

      {song ? (
        <Card title={t('admin.publishTitle')}>
          <Checkbox
            label={t('admin.freeSample')}
            checked={song.free_sample}
            disabled={busy}
            onChange={(free_sample) =>
              void run(async () => setSong(await updateSong(song.id, { free_sample })))
            }
          />
          {song.status === 'published' ? (
            <Button
              label={t('admin.unpublish')}
              variant="secondary"
              disabled={busy}
              onPress={() =>
                void run(async () =>
                  setSong(await updateSong(song.id, { status: 'draft', published_at: null })),
                )
              }
            />
          ) : (
            <>
              {missing.length ? (
                <Text tone="secondary">
                  {t('admin.publishNeeds', {
                    missing: missing.map((m) => t(`admin.needs.${m}`)).join(', '),
                  })}
                </Text>
              ) : null}
              <Button
                label={t('admin.publish')}
                disabled={busy || missing.length > 0}
                onPress={() =>
                  void run(async () =>
                    setSong(
                      await updateSong(song.id, {
                        ...fields,
                        ...licence,
                        status: 'published',
                        published_at: new Date().toISOString(),
                      }),
                    ),
                  )
                }
              />
            </>
          )}
          <Button
            label={confirmDelete ? t('admin.confirmDelete') : t('admin.delete')}
            variant={confirmDelete ? 'danger' : 'secondary'}
            disabled={busy}
            onPress={() => {
              if (!confirmDelete) {
                setConfirmDelete(true);
                return;
              }
              void run(async () => {
                await deleteSong(song.id);
                onClose();
              });
            }}
          />
        </Card>
      ) : null}
    </View>
  );
}
