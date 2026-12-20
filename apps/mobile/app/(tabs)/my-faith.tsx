import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Bookmark,
  BookText,
  LogOut,
  Music,
  NotebookPen,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
} from 'lucide-react-native';
import { doneOn, localDateKey } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import {
  Button,
  Card,
  IconButton,
  ListItem,
  Screen,
  SkeletonGroup,
  Text,
  Tile,
} from '@/components';
import { signOut, useSession } from '@/features/account/auth';
import { activeEntries, useAnnotationsStore } from '@/features/bible/annotations-store';
import { useNotesStore } from '@/features/bible/notes-store';
import { journalList, useJournalStore } from '@/features/journal/journal-store';
import { activeLists, useListsStore } from '@/features/lists/lists-store';
import { useMomentStore } from '@/features/moment/moment-store';
import { useAccess } from '@/features/paywall/access';
import { isBackendConfigured } from '@/lib/env';
import { useTheme } from '@/theme/ThemeProvider';

export default function MyFaith() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { session, loading } = useSession();
  const email = session?.user.email ?? '';
  const savedCount = useAnnotationsStore(
    (s) => activeEntries(s.favorites).length + activeEntries(s.highlights).length,
  );
  const noteCount = useNotesStore((s) => activeEntries(s.notes).length);
  const entryCount = useJournalStore((s) => journalList(s.entries).length);
  const plus = useAccess().premium;
  const listCount = useListsStore((s) => activeLists(s.lists).length);
  const momentTotal = useMomentStore((s) => s.activities.length);
  const momentDone = useMomentStore(
    (s) => doneOn(s.today, localDateKey(new Date()), s.activities).length,
  );

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="title">{t('myFaith.title')}</Text>
        <IconButton
          icon={Settings}
          accessibilityLabel={t('myFaith.settings')}
          onPress={() => router.push('/settings')}
        />
      </View>

      <Card>
        {loading ? (
          <SkeletonGroup lines={2} label={t('a11y.loadingContent')} />
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: colors.surfaceSecondary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {session && email ? (
                  <Text variant="heading" tone="brand">
                    {email.charAt(0).toUpperCase()}
                  </Text>
                ) : (
                  <UserRound color={colors.primary} size={26} strokeWidth={1.75} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {session ? email : t('myFaith.guest')}
                </Text>
                <Text variant="caption" tone="secondary">
                  {session ? t('myFaith.signedInSubtitle') : t('myFaith.guestSubtitle')}
                </Text>
              </View>
            </View>
            {session ? (
              <ListItem icon={LogOut} title={t('account.signOut')} onPress={() => void signOut()} />
            ) : isBackendConfigured ? (
              <Button
                label={t('account.signIn')}
                variant="secondary"
                onPress={() => router.push('/auth/sign-in')}
              />
            ) : null}
          </>
        )}
      </Card>

      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Tile
            icon={NotebookPen}
            title={t('myFaith.journal')}
            subtitle={t('myFaith.entryCount', { count: entryCount })}
            onPress={() => router.push('/journal')}
          />
          <Tile
            icon={Bookmark}
            title={t('myFaith.favorites')}
            subtitle={t('myFaith.savedCount', { count: savedCount })}
            onPress={() => router.push('/favorites')}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Tile
            icon={BookText}
            title={t('myFaith.notes')}
            subtitle={t('myFaith.noteCount', { count: noteCount })}
            onPress={() => router.push('/notes')}
          />
          <Tile
            icon={Music}
            title={t('myFaith.lists')}
            subtitle={t('myFaith.listCount', { count: listCount })}
            onPress={() => router.push('/lists')}
          />
        </View>
      </View>

      <View style={{ gap: spacing.xs }}>
        <View>
          <Text variant="heading">{t('myFaith.dailyMomentTitle')}</Text>
          <Text variant="caption" tone="secondary">
            {t('myFaith.dailyMomentSubtitle')}
          </Text>
        </View>
        {momentTotal === 0 ? (
          <Card>
            <Text variant="body">{t('myFaith.dailyMomentBody')}</Text>
            <Button
              label={t('myFaith.dailyMomentSetUp')}
              variant="secondary"
              onPress={() => router.push('/moment')}
            />
          </Card>
        ) : (
          <ListItem
            icon={Sun}
            title={
              momentDone === momentTotal
                ? t('myFaith.dailyMomentAllDone')
                : t('myFaith.dailyMomentProgress', { done: momentDone, total: momentTotal })
            }
            accessibilityHint={t('myFaith.dailyMomentOpenHint')}
            onPress={() => router.push('/moment')}
          />
        )}
      </View>

      <ListItem
        icon={Sparkles}
        title={t('plus.title')}
        value={plus ? t('plus.statusActive') : t('plus.statusFree')}
        onPress={() => router.push('/subscribe')}
      />

      <ListItem
        icon={ShieldCheck}
        title={t('myFaith.privacy')}
        onPress={() => router.push('/privacy')}
      />
    </Screen>
  );
}
