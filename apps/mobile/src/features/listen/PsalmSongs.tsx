import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Music } from 'lucide-react-native';
import { formatDuration } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Card, ListItem, Text } from '@/components';
import { tracksForPsalm } from './music';
import { playTrack } from './player';

/** Under a psalm in the reader: the songs that sing it. */
export function PsalmSongs({ book, chapter }: { book: string; chapter: number }) {
  const { t } = useTranslation();
  if (book !== 'PSA') return null;
  const tracks = tracksForPsalm(chapter);
  if (!tracks.length) return null;
  return (
    <Card style={{ gap: spacing.xs, marginTop: spacing.md }}>
      <Text variant="heading" accessibilityRole="header">
        {t('listen.songsForPsalm')}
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
