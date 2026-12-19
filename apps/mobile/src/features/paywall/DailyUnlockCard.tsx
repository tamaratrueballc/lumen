import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { canUnlockToday, todaysUnlock, type DailyUnlock } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Banner, Button, Card, Text } from '@/components';
import { useSession } from '@/features/account/auth';
import { isBackendConfigured } from '@/lib/env';
import { useIsOffline } from '@/lib/network';
import { useAccess, useUnlockToday } from './access';

/**
 * The free unlock of the day (D-32) for one song or study text: a button when it is still
 * free today, what was chosen when it is used, or a way to make a free account.
 */
export function DailyUnlockCard({
  kind,
  id,
  onUnlocked,
}: {
  kind: DailyUnlock['kind'];
  id: string;
  onUnlocked?: () => void;
}) {
  const { t } = useTranslation();
  const { session, loading } = useSession();
  const access = useAccess();
  const offline = useIsOffline();
  const unlock = useUnlockToday();
  if (!isBackendConfigured || loading || access.premium) return null;

  const today = new Date();
  const used = todaysUnlock(access, today);
  const what = t(kind === 'song' ? 'plus.unlockWhatSong' : 'plus.unlockWhatStudy');

  if (!session) {
    return (
      <Card style={{ gap: spacing.sm }}>
        <Text variant="heading" accessibilityRole="header">
          {t('plus.unlockTitle')}
        </Text>
        <Text variant="body" tone="secondary">
          {t('plus.unlockNeedsAccount')}
        </Text>
        <Button
          label={t('plus.createFreeAccount')}
          variant="secondary"
          onPress={() => router.push('/auth/sign-up')}
        />
      </Card>
    );
  }

  if (!canUnlockToday(access, today)) {
    return (
      <Card style={{ gap: spacing.xs }}>
        <Text variant="heading" accessibilityRole="header">
          {t('plus.unlockUsedTitle')}
        </Text>
        <Text variant="body" tone="secondary">
          {t(used?.kind === 'song' ? 'plus.unlockUsedSong' : 'plus.unlockUsedStudy')}
        </Text>
      </Card>
    );
  }

  return (
    <Card style={{ gap: spacing.sm }}>
      <Text variant="heading" accessibilityRole="header">
        {t('plus.unlockTitle')}
      </Text>
      <Text variant="body" tone="secondary">
        {t('plus.unlockBody', { what })}
      </Text>
      {unlock.isError ? (
        <Banner
          tone="error"
          title={t('plus.unlockFailedTitle')}
          body={t('plus.unlockFailedBody')}
        />
      ) : null}
      <Button
        label={t('plus.unlockAction', { what })}
        disabled={offline || unlock.isPending}
        onPress={() =>
          unlock.mutate(
            { kind, id },
            {
              onSuccess: (result) => {
                if (result.kind === kind && result.id === id) onUnlocked?.();
              },
            },
          )
        }
      />
      {offline ? (
        <Text variant="caption" tone="secondary">
          {t('plus.unlockOffline')}
        </Text>
      ) : null}
    </Card>
  );
}
