import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BookOpenText, Music, Pause, Play, RotateCcw, RotateCw } from 'lucide-react-native';
import { formatDuration, formatReference } from '@lumen/core';
import { radii, spacing, touchTarget } from '@lumen/ui-tokens';
import {
  Artwork,
  Banner,
  Button,
  Card,
  EmptyState,
  IconButton,
  Screen,
  StackHeader,
  Text,
} from '@/components';
import { useReaderStore } from '@/features/bible/reader-store';
import {
  SKIP_SECONDS,
  playTrack,
  seekTo,
  togglePlay,
  useNowPlaying,
} from '@/features/listen/player';
import { SUBSCRIBE_HREF } from '@/features/paywall/access';
import { useTheme } from '@/theme/ThemeProvider';

/** The song playing: controls, the psalm it sings, and its words. */
export default function PlayerScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const goTo = useReaderStore((s) => s.goTo);
  const { track, playing, loading, position, duration, sourceError } = useNowPlaying();
  const [barWidth, setBarWidth] = useState(0);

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

      <Artwork variant="dawn" radius={radii.card + 4} style={{ aspectRatio: 1.4 }} />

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

      <Button
        label={t('player.readPsalm', { reference })}
        variant="secondary"
        icon={BookOpenText}
        onPress={readPsalm}
      />

      <Card style={{ gap: spacing.sm }}>
        <Text variant="heading" accessibilityRole="header">
          {t('player.lyrics')}
        </Text>
        {track.lyrics.length === 0 ? (
          <Text variant="body" tone="secondary">
            {t('player.noLyrics')}
          </Text>
        ) : (
          track.lyrics.map((section, i) => (
            <View key={i} style={{ gap: 2 }}>
              {section.label ? (
                <Text variant="label" tone="secondary">
                  {section.label}
                </Text>
              ) : null}
              {section.lines.map((line, j) => (
                <Text key={j} variant="editorial" accessibilityLanguage="en">
                  {line}
                </Text>
              ))}
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}
