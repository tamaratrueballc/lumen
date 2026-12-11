import { Alert, Share, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Download, FileText, Trash2 } from 'lucide-react-native';
import { spacing } from '@lumen/ui-tokens';
import {
  Banner,
  Button,
  Card,
  ListItem,
  Screen,
  SkeletonGroup,
  StackHeader,
  Text,
} from '@/components';
import { useSession } from '@/features/account/auth';
import { useDeleteMyAccount, useExportMyData } from '@/features/account/data-rights';
import { useIsOffline } from '@/lib/network';

export default function PrivacyScreen() {
  const { t } = useTranslation();
  const { session, loading } = useSession();
  const offline = useIsOffline();
  const exportData = useExportMyData();
  const deleteAccount = useDeleteMyAccount();

  const onExport = () =>
    exportData.mutate(undefined, {
      onSuccess: (json) => void Share.share({ title: t('account.exportData'), message: json }),
    });

  const onDelete = () =>
    Alert.alert(t('account.deleteConfirmTitle'), t('account.deleteConfirmBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('account.deleteConfirmAction'),
        style: 'destructive',
        onPress: () =>
          deleteAccount.mutate(undefined, {
            onSuccess: () => {
              Alert.alert(t('account.deleted'));
              router.back();
            },
          }),
      },
    ]);

  return (
    <Screen edges={[]}>
      <StackHeader title={t('myFaith.privacy')} />
      <Text variant="body" tone="secondary">
        {t('onboarding.account.privacyNote')}
      </Text>
      {loading ? (
        <SkeletonGroup label={t('a11y.loadingContent')} />
      ) : !session ? (
        <Banner title={t('account.requiresAccount')} body={t('account.guestBody')} />
      ) : (
        <View style={{ gap: spacing.md }}>
          {exportData.isError || deleteAccount.isError ? (
            <Banner
              tone="error"
              title={offline ? t('states.offlineTitle') : t('states.errorTitle')}
              body={t('states.errorBody')}
            />
          ) : null}
          <Card>
            <Text variant="bodyStrong">{t('account.exportData')}</Text>
            <Text variant="caption" tone="secondary">
              {t('account.exportDescription')}
            </Text>
            <Button
              icon={Download}
              variant="secondary"
              label={t('account.exportData')}
              onPress={onExport}
              loading={exportData.isPending}
              disabled={offline}
            />
          </Card>
          <Card>
            <Text variant="bodyStrong">{t('account.deleteAccount')}</Text>
            <Text variant="caption" tone="secondary">
              {t('account.deleteDescription')}
            </Text>
            <Button
              icon={Trash2}
              variant="destructive"
              label={t('account.deleteAccount')}
              onPress={onDelete}
              loading={deleteAccount.isPending}
              disabled={offline}
            />
          </Card>
        </View>
      )}
      <Card>
        <ListItem
          icon={FileText}
          title={t('legal.privacyTitle')}
          onPress={() => router.push('/legal/privacy')}
        />
        <ListItem
          icon={FileText}
          title={t('legal.termsTitle')}
          onPress={() => router.push('/legal/terms')}
        />
      </Card>
    </Screen>
  );
}
