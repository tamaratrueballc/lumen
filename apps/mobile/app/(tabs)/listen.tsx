import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Music } from 'lucide-react-native';
import { formatDuration, formatReference, songIllustration, type MusicTrack } from '@lumen/core';
import { radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { Banner, EmptyState, Screen, Text, Watercolor } from '@/components';
import { MUSIC } from '@/features/listen/music';
import { useAllTracks } from '@/features/listen/server-songs';
import { usePlayerStore } from '@/features/listen/player';
import { useCanPlay, useOpenSong } from '@/features/paywall/access';
import { useTheme } from '@/theme/ThemeProvider';

/** Songs bundled with the app, then the ones uploaded from the admin panel (D-28). */
export default function Listen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { includesDemo, includesUnverified } = MUSIC;
  const tracks = useAllTracks();

  return (
    <Screen title={t('listen.title')}>
      <Watercolor
        name="harp"
        scrim={{ fade: colors.background }}
        radius={radii.card + 4}
        style={{ minHeight: 180 }}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end', padding: spacing.lg }}>
          <Text variant="body">{t('listen.intro')}</Text>
        </View>
      </Watercolor>

      {includesDemo || includesUnverified ? (
        <Banner
          tone="warning"
          title={t('listen.notForReleaseTitle')}
          body={t('listen.notForReleaseBody')}
        />
      ) : null}

      {tracks.length === 0 ? (
        <EmptyState icon={Music} title={t('listen.emptyTitle')} body={t('listen.emptyBody')} />
      ) : (
        <View>
          {tracks.map((track, i) => (
            <TrackRow key={track.id} track={track} first={i === 0} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function TrackRow({ track, first }: { track: MusicTrack; first: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const current = usePlayerStore((s) => s.trackId === track.id);
  const open = useOpenSong();
  const locked = !useCanPlay()(track);
  const passage = formatReference(track.passage);
  const duration = formatDuration(track.duration);
  const badge = [
    track.demo ? t('listen.demoBadge') : track.unverified ? t('listen.unverifiedBadge') : null,
    locked ? t('plus.badge') : track.freeSample ? t('plus.freeSample') : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        current ? t('listen.nowPlaying') : '',
        t('listen.rowA11y', { title: track.title, artist: track.artist, passage, duration }),
        badge,
      ]
        .filter(Boolean)
        .join('. ')}
      accessibilityHint={locked ? t('plus.lockedHint') : t('listen.openHint')}
      onPress={() => open(track)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        minHeight: touchTarget,
        paddingVertical: spacing.sm,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.border,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Watercolor
        name={songIllustration(track)}
        radius={radii.control}
        style={{ width: 56, height: 56 }}
      />
      <View style={{ flex: 1, gap: 2 }}>
        {current ? (
          <Text variant="eyebrow" tone="brand">
            {t('listen.nowPlaying')}
          </Text>
        ) : null}
        <Text variant="bodyStrong" numberOfLines={2}>
          {track.title}
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={1}>
          {t('common.pair', { first: passage, second: duration })}
        </Text>
        {badge ? (
          <Text variant="label" tone="secondary">
            {badge}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
