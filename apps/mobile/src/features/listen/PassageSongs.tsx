import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Music } from 'lucide-react-native';
import { formatDuration, songsForChapter } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Card, ListItem, Text } from '@/components';
import { playTrack } from './player';
import { useAllTracks } from './server-songs';

/** Under a chapter in the reader: the songs that sing any part of it, in any book. */
export function PassageSongs({ book, chapter }: { book: string; chapter: number }) {
  const { t } = useTranslation();
  const tracks = songsForChapter(useAllTracks(), book, chapter);
  if (!tracks.length) return null;
  return (
    <Card style={{ gap: spacing.xs, marginTop: spacing.md }}>
      <Text variant="heading" accessibilityRole="header">
        {t('listen.songsForChapter')}
      </Text>
      <View>
        {tracks.map((track) => (
          <ListItem
            key={track.id}
            icon={Music}
            title={track.title}
            subtitle={t('common.pair', {
              first: track.artist,
              second: formatDuration(track.duration),
            })}
            onPress={() => {
              playTrack(track);
              router.push('/player');
            }}
          />
        ))}
      </View>
    </Card>
  );
}
