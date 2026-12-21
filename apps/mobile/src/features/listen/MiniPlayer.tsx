import { ActivityIndicator, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pause, Play } from 'lucide-react-native';
import { radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { songIllustration } from '@lumen/core';
import { IconButton, Text, Watercolor } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';
import { togglePlay, useNowPlaying } from './player';

/** Persistent player above the tab bar: the song playing, and play/pause. */
export function MiniPlayer() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { track, playing, loading } = useNowPlaying();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        minHeight: touchTarget + spacing.md,
        marginHorizontal: spacing.xs,
        marginBottom: spacing.xs,
        padding: spacing.xs,
        borderRadius: radii.card,
        backgroundColor: colors.primary,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          track
            ? t('miniPlayer.nowPlayingA11y', { title: track.title, artist: track.artist })
            : `${t('miniPlayer.label')}: ${t('miniPlayer.nothingPlaying')}`
        }
        accessibilityHint={track ? t('miniPlayer.openPlayer') : t('miniPlayer.openListen')}
        onPress={() => (track ? router.push('/player') : router.navigate('/listen'))}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
      >
        <Watercolor
          name={track ? songIllustration(track) : 'harp'}
          radius={radii.control - 2}
          style={{ width: 44, height: 44 }}
        />
        <View style={{ flex: 1 }}>
          <Text variant="label" tone="onPrimary" numberOfLines={1}>
            {track ? track.title : t('miniPlayer.nothingPlaying')}
          </Text>
          <Text variant="caption" tone="onPrimary" numberOfLines={1} style={{ opacity: 0.85 }}>
            {track ? track.artist : t('miniPlayer.chooseSong')}
          </Text>
        </View>
      </Pressable>
      {track ? (
        loading ? (
          <View style={{ width: touchTarget, height: touchTarget, justifyContent: 'center' }}>
            <ActivityIndicator color={colors.onPrimary} accessibilityLabel={t('player.loading')} />
          </View>
        ) : (
          <IconButton
            icon={playing ? Pause : Play}
            tone="onPrimary"
            accessibilityLabel={playing ? t('miniPlayer.pause') : t('miniPlayer.play')}
            onPress={() => togglePlay(playing)}
          />
        )
      ) : null}
    </View>
  );
}
