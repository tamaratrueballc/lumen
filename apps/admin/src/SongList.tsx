import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatDuration } from '@lumen/core';
import { radii, spacing } from '@lumen/ui-tokens';
import { listSongs, type Song } from './api';
import { Button, Card, Text, colors } from './ui';

export function SongList({ onOpen }: { onOpen: (id: string | 'new') => void }) {
  const { t } = useTranslation();
  const [songs, setSongs] = useState<Song[] | null>(null);
  const [failed, setFailed] = useState(false);

  const fetchSongs = useCallback(() => {
    listSongs()
      .then(setSongs)
      .catch(() => setFailed(true));
  }, []);
  useEffect(fetchSongs, [fetchSongs]);
  const load = () => {
    setFailed(false);
    fetchSongs();
  };

  return (
    <Card title={t('admin.songsTitle')}>
      <Button label={t('admin.newSong')} onPress={() => onOpen('new')} />
      {failed ? (
        <View style={{ gap: spacing.xs }}>
          <Text tone="error">{t('admin.loadFailed')}</Text>
          <Button label={t('admin.retry')} variant="secondary" onPress={load} />
        </View>
      ) : songs === null ? (
        <Text tone="secondary">{t('admin.loading')}</Text>
      ) : songs.length === 0 ? (
        <Text tone="secondary">{t('admin.noSongs')}</Text>
      ) : (
        songs.map((song) => (
          <Pressable
            key={song.id}
            accessibilityRole="button"
            onPress={() => onOpen(song.id)}
            style={({ pressed }) => ({
              padding: spacing.sm,
              borderRadius: radii.control,
              borderWidth: 1,
              borderColor: colors.border,
              opacity: pressed ? 0.7 : 1,
              gap: 2,
            })}
          >
            <Text bold>{song.title}</Text>
            <Text tone="secondary" size={15}>
              {[
                song.status === 'published' ? t('admin.statusPublished') : t('admin.statusDraft'),
                song.duration_seconds ? formatDuration(song.duration_seconds) : t('admin.noAudio'),
                ...(song.free_sample ? [t('admin.freeSampleBadge')] : []),
              ].join(' · ')}
            </Text>
          </Pressable>
        ))
      )}
    </Card>
  );
}
