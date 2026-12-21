import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  BookOpenText,
  ListPlus,
  Music,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipForward,
} from 'lucide-react-native';
import { formatDuration, formatReference, songIllustration } from '@lumen/core';
import { radii, spacing, touchTarget } from '@lumen/ui-tokens';
import {
  Banner,
  Button,
  EmptyState,
  IconButton,
  Screen,
  StackHeader,
  Watercolor,
  Text,
} from '@/components';
import { useReaderStore } from '@/features/bible/reader-store';
import {
  SKIP_SECONDS,
  playNextInQueue,
  playTrack,
  seekTo,
  togglePlay,
  useNextInQueue,
  useNowPlaying,
  usePlayerStore,
} from '@/features/listen/player';
import { SyncedLyrics } from '@/features/listen/SyncedLyrics';
import { useServerSongsStore, useSyncServerSongs } from '@/features/listen/server-songs';
import { SUBSCRIBE_HREF } from '@/features/paywall/access';
import { useTheme } from '@/theme/ThemeProvider';

/** The song playing: controls, the psalm it sings, and its words. */
export default function PlayerScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const goTo = useReaderStore((s) => s.goTo);
  const { track, playing, loading, position, duration, sourceError } = useNowPlaying();
  // The song's newest lyrics and marks (D-33): fetched again on opening, so marks saved in the
  // panel while the song was already playing show up without playing it again.
  useSyncServerSongs({ fresh: true });
  const latest = useServerSongsStore((s) =>
    track ? s.tracks.find((x) => x.id === track.id) : undefined,
  );
  const [barWidth, setBarWidth] = useState(0);
  const next = useNextInQueue();
  const queueName = usePlayerStore((s) => s.queue?.name ?? '');

  if (!track) {
    return (
      <Screen edges={[]}>
        <StackHeader title={t('player.title')} />
        <EmptyState
          icon={Music}
          title={t('player.notFoundTitle')}
          action={{ label: t('player.backToListen'), onPress: () => router.navigate('/listen') }}
        />
      </Screen>
    );
  }

  const reference = formatReference(track.passage);
  const progress = duration > 0 ? Math.min(1, position / duration) : 0;
  const now = formatDuration(position);
  const total = formatDuration(duration);
  const skip = (delta: number) => seekTo(position + delta, duration);
  const readPsalm = () => {
    goTo(
      { book: track.passage.book, chapter: track.passage.startChapter },
      track.passage.startVerse,
    );
    router.navigate('/bible');
  };

  return (
    <Screen edges={[]}>
      <StackHeader title={t('player.title')} />

      {track.demo ? (
        <Banner tone="warning" title={t('player.demoTitle')} body={t('player.demoBody')} />
      ) : track.unverified ? (
        <Banner
          tone="warning"
          title={t('player.unverifiedTitle')}
          body={t('player.unverifiedBody')}
        />
      ) : null}

      {sourceError === 'locked' ? (
        <Banner
          tone="info"
          title={t('plus.lockedSongTitle')}
          body={t('plus.lockedSongBody')}
          action={{ label: t('plus.see'), onPress: () => router.push(SUBSCRIBE_HREF) }}
        />
      ) : sourceError ? (
        <Banner
          tone="warning"
          title={t(sourceError === 'offline' ? 'player.offlineTitle' : 'player.unavailableTitle')}
          body={t(sourceError === 'offline' ? 'player.offlineBody' : 'player.unavailableBody')}
          action={{ label: t('player.tryAgain'), onPress: () => playTrack(track) }}
        />
      ) : null}

      <Watercolor
        name={songIllustration(track)}
        radius={radii.card + 4}
        style={{ width: '100%', maxWidth: 360, aspectRatio: 1, alignSelf: 'center' }}
      />

      <View style={{ gap: spacing.xxs }}>
        <Text variant="title" accessibilityRole="header">
          {track.title}
        </Text>
        <Text variant="body" tone="secondary">
          {t('common.pair', { first: track.artist, second: reference })}
        </Text>
      </View>

      <View style={{ gap: spacing.xxs }}>
        <Pressable
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('player.progressA11y')}
          accessibilityValue={{
            text: t('player.progressValue', { position: now, duration: total }),
          }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) =>
            skip(e.nativeEvent.actionName === 'increment' ? SKIP_SECONDS : -SKIP_SECONDS)
          }
          onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
          onPress={(e) => {
            if (barWidth > 0) seekTo((e.nativeEvent.locationX / barWidth) * duration, duration);
          }}
          style={{ minHeight: touchTarget, justifyContent: 'center' }}
        >
          <View
            style={{
              height: 6,
              borderRadius: radii.pill,
              backgroundColor: colors.border,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${progress * 100}%`,
                height: '100%',
                backgroundColor: colors.primary,
              }}
            />
          </View>
        </Pressable>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between' }}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <Text variant="caption" tone="secondary">
            {now}
          </Text>
          <Text variant="caption" tone="secondary">
            {total}
          </Text>
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          gap: spacing.lg,
        }}
      >
        <IconButton
          icon={RotateCcw}
          accessibilityLabel={t('player.back', { seconds: SKIP_SECONDS })}
          onPress={() => skip(-SKIP_SECONDS)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            loading ? t('player.loading') : playing ? t('player.pause') : t('player.play')
          }
          accessibilityState={{ busy: loading }}
          disabled={loading}
          onPress={() =>
            sourceError === 'locked'
              ? router.push(SUBSCRIBE_HREF)
              : sourceError
                ? playTrack(track)
                : togglePlay(playing)
          }
          style={({ pressed }) => ({
            width: touchTarget + 24,
            height: touchTarget + 24,
            borderRadius: radii.pill,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.8 : 1,
          })}
        >
          {loading ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : playing ? (
            <Pause color={colors.onPrimary} size={32} strokeWidth={1.75} />
          ) : (
            <Play color={colors.onPrimary} size={32} strokeWidth={1.75} />
          )}
        </Pressable>
        <IconButton
          icon={RotateCw}
          accessibilityLabel={t('player.forward', { seconds: SKIP_SECONDS })}
          onPress={() => skip(SKIP_SECONDS)}
        />
      </View>

      {next ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Text variant="caption" tone="secondary">
              {t('lists.playingList', { name: queueName })}
            </Text>
            <Text variant="body">{t('lists.next', { title: next.title })}</Text>
          </View>
          <IconButton
            icon={SkipForward}
            accessibilityLabel={t('lists.skipNext')}
            onPress={() => playNextInQueue()}
          />
        </View>
      ) : null}

      <Button
        label={t('player.readPsalm', { reference })}
        variant="secondary"
        icon={BookOpenText}
        onPress={readPsalm}
      />

      <Button
        label={t('player.addToList')}
        variant="secondary"
        icon={ListPlus}
        onPress={() =>
          router.push({ pathname: '/add-to-list', params: { kind: 'song', id: track.id } })
        }
      />

      <SyncedLyrics
        track={latest ? { ...track, lyrics: latest.lyrics, cues: latest.cues } : track}
        position={position}
        onSeek={(seconds) => seekTo(seconds, duration)}
        onOpenVerse={(v) => {
          goTo({ book: v.book, chapter: v.chapter }, v.verse);
          router.navigate('/bible');
        }}
      />
    </Screen>
  );
}
