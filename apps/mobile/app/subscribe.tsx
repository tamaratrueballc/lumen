import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import { PLANS, formatPlanPrice, type Access } from '@lumen/core';
import { icon as iconTokens, radii, spacing } from '@lumen/ui-tokens';
import {
  Artwork,
  Banner,
  Button,
  Card,
  Screen,
  SkeletonGroup,
  StackHeader,
  Text,
} from '@/components';
import { useSession } from '@/features/account/auth';
import { findTrack, playTrack } from '@/features/listen/player';
import { useAccess, useAccessSync } from '@/features/paywall/access';
import { DailyUnlockCard } from '@/features/paywall/DailyUnlockCard';
import { isBackendConfigured } from '@/lib/env';
import { useIsOffline } from '@/lib/network';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * LUMEN Plus (D-30): what is always free, what comes with a subscription, and the person's
 * own access. Buying opens when the app is in the stores (RevenueCat, not yet authorised);
 * until then there is no purchase button, only invitations from the owner.
 */
export default function SubscribeScreen() {
  const { t } = useTranslation();
  const { song: songId } = useLocalSearchParams<{ song?: string }>();
  const song = findTrack(songId);
  const { session, loading } = useSession();
  const userId = session?.user.id ?? null;
  const query = useAccessSync(loading ? undefined : userId);
  const access = useAccess();
  const offline = useIsOffline();
  const detail = useAccessDetail(access);
  const checking = loading || (!!userId && query.isPending && !access.premium);

  return (
    <Screen edges={[]}>
      <StackHeader title={t('plus.title')} />

      <Artwork variant="dawn" hills={false} radius={radii.card + 4} style={{ minHeight: 140 }}>
        <View style={{ flex: 1, justifyContent: 'flex-end', padding: spacing.lg }}>
          <Text variant="title" style={{ color: 'rgba(255, 255, 255, 0.98)' }}>
            {t('plus.title')}
          </Text>
          <Text variant="body" style={{ color: 'rgba(255, 255, 255, 0.92)' }}>
            {t('plus.tagline')}
          </Text>
        </View>
      </Artwork>

      {offline && userId ? (
        <Banner tone="warning" title={t('plus.offlineTitle')} body={t('plus.offlineBody')} />
      ) : null}
      {query.isError && !offline ? (
        <Banner
          tone="error"
          title={t('plus.errorTitle')}
          body={t('plus.errorBody')}
          action={{ label: t('player.tryAgain'), onPress: () => void query.refetch() }}
        />
      ) : null}

      {checking ? (
        <Card>
          <SkeletonGroup lines={2} label={t('a11y.loadingContent')} />
        </Card>
      ) : access.premium ? (
        <Card style={{ gap: spacing.xs }}>
          <Text variant="heading" accessibilityRole="header">
            {t('plus.activeTitle')}
          </Text>
          <Text variant="body" tone="secondary">
            {detail}
          </Text>
        </Card>
      ) : (
        <Banner tone="info" title={t('plus.soonTitle')} body={t('plus.soonBody')} />
      )}

      {song && !access.premium ? (
        <View style={{ gap: spacing.sm }}>
          <Text variant="body">{t('plus.songLocked', { title: song.title })}</Text>
          <DailyUnlockCard
            kind="song"
            id={song.id}
            onUnlocked={() => {
              void playTrack(song);
              router.replace('/player');
            }}
          />
        </View>
      ) : null}

      <Plans />

      <Benefits
        title={t('plus.includedTitle')}
        lines={[t('plus.included1'), t('plus.included2'), t('plus.included3'), t('plus.included4')]}
      />
      <Text variant="body" tone="secondary">
        {t('plus.trial')}
      </Text>
      <Benefits
        title={t('plus.freeTitle')}
        lines={[t('plus.free1'), t('plus.free2'), t('plus.free3'), t('plus.free4')]}
      />

      {!checking && !access.premium && isBackendConfigured ? (
        <Card style={{ gap: spacing.sm }}>
          <Text variant="heading" accessibilityRole="header">
            {t('plus.invitationTitle')}
          </Text>
          <Text variant="body" tone="secondary">
            {session?.user.email
              ? t('plus.invitationSignedIn', { email: session.user.email })
              : t('plus.invitationBody')}
          </Text>
          {session ? null : (
            <Button
              label={t('account.signIn')}
              variant="secondary"
              onPress={() => router.push('/auth/sign-in')}
            />
          )}
        </Card>
      ) : null}
    </Screen>
  );
}

function useAccessDetail(access: Access): string {
  const { t, i18n } = useTranslation();
  const day = (iso: string) =>
    new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(i18n.language, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  if (access.source === 'admin') return t('plus.byAdmin');
  if (access.source === 'invitation')
    return access.endsOn
      ? t('plus.byInvitationUntil', { date: day(access.endsOn) })
      : t('plus.byInvitation');
  if (access.expiresAt)
    return t(access.trial ? 'plus.trialUntil' : 'plus.renewsOn', { date: day(access.expiresAt) });
  return t('plus.activeTitle');
}

function Benefits({ title, lines }: { title: string; lines: string[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
      {lines.map((line) => (
        <View
          key={line}
          style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start' }}
        >
          <Check
            size={iconTokens.sizeSmall}
            strokeWidth={iconTokens.strokeWidth}
            color={colors.primary}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ marginTop: 3 }}
          />
          <Text variant="body" style={{ flex: 1 }}>
            {line}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Plans() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      {PLANS.map((plan) => (
        <Card key={plan.id} style={{ gap: spacing.xxs }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm }}>
            <Text variant="bodyStrong">{t(`plus.plan.${plan.id}`)}</Text>
            {plan.savingPercent ? (
              <Text variant="label" style={{ color: colors.primary }}>
                {t('plus.save', { percent: plan.savingPercent })}
              </Text>
            ) : null}
          </View>
          <Text variant="heading">
            {t(`plus.price.${plan.id}`, { price: formatPlanPrice(plan.price, i18n.language) })}
          </Text>
          {plan.perMonth ? (
            <Text variant="caption" tone="secondary">
              {t('plus.perMonth', { price: formatPlanPrice(plan.perMonth, i18n.language) })}
            </Text>
          ) : null}
        </Card>
      ))}
      <Text variant="caption" tone="secondary">
        {t('plus.pricesNote')}
      </Text>
    </View>
  );
}
