import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { LogOut, NotebookPen, Settings, Shield, UserRound } from 'lucide-react-native';
import { spacing } from '@lumen/ui-tokens';
import { Card, EmptyState, ListItem, Screen, SkeletonGroup, Text } from '@/components';
import { signOut, useSession } from '@/features/account/auth';
import { isBackendConfigured } from '@/lib/env';

export default function MyFaith() {
  const { t } = useTranslation();
  const { session, loading } = useSession();
  return (
    <Screen title={t('myFaith.title')}>
      <Card>
        <EmptyState
          icon={NotebookPen}
          eyebrow={t('common.comingSoon')}
          title={t('myFaith.journalTitle')}
          body={t('myFaith.journalBody')}
        />
      </Card>

      <View style={{ gap: spacing.xs }}>
        <Text variant="heading">{t('myFaith.account')}</Text>
        <Card>
          {loading ? (
            <SkeletonGroup lines={2} label={t('a11y.loadingContent')} />
          ) : session ? (
            <>
              <ListItem
                icon={UserRound}
                title={t('account.signedInAs', { email: session.user.email ?? '' })}
              />
              <ListItem icon={LogOut} title={t('account.signOut')} onPress={() => void signOut()} />
            </>
          ) : (
            <>
              <Text variant="bodyStrong">{t('account.guestTitle')}</Text>
              <Text variant="caption" tone="secondary">
                {t('account.guestBody')}
              </Text>
              {isBackendConfigured ? (
                <ListItem
                  icon={UserRound}
                  title={t('account.signIn')}
                  onPress={() => router.push('/auth/sign-in')}
                />
              ) : null}
            </>
          )}
        </Card>
      </View>

      <Card>
        <ListItem
          icon={Settings}
          title={t('myFaith.settings')}
          onPress={() => router.push('/settings')}
        />
        <ListItem
          icon={Shield}
          title={t('myFaith.privacy')}
          onPress={() => router.push('/privacy')}
        />
      </Card>
    </Screen>
  );
}
