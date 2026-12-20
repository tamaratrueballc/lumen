import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Lock, NotebookPen, Plus, ShieldCheck } from 'lucide-react-native';
import { spacing, touchTarget } from '@lumen/ui-tokens';
import { Banner, Button, EmptyState, ListItem, Screen, StackHeader, Text } from '@/components';
import { useSession } from '@/features/account/auth';
import { journalList, useJournalStore } from '@/features/journal/journal-store';
import { useJournalLock } from '@/features/journal/journal-lock';
import { useTheme } from '@/theme/ThemeProvider';

/** The user's private journal, newest first. */
export default function JournalScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { session } = useSession();
  const entries = journalList(useJournalStore((s) => s.entries));
  const openNew = () => router.push('/journal-entry');
  const lock = useJournalLock((s) =>
    session && s.userId === session.user.id ? s.status : 'unknown',
  );
  const lockValue =
    lock === 'unlocked'
      ? t('journalLock.stateOn')
      : lock === 'locked'
        ? t('journalLock.stateLocked')
        : lock === 'off'
          ? t('journalLock.stateOff')
          : undefined;

  return (
    <Screen edges={[]}>
      <StackHeader title={t('journal.title')} />
      <Text variant="body" tone="secondary">
        {t('journal.intro')}
      </Text>
      <View accessible style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <Lock color={colors.primary} size={20} strokeWidth={1.75} />
        <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
          {lock === 'unlocked'
            ? t('journalLock.privacyEncrypted')
            : session
              ? t('journal.privacySignedIn')
              : t('journal.privacyDevice')}
        </Text>
      </View>
      {lock === 'locked' ? (
        <Banner
          tone="info"
          title={t('journalLock.lockedBannerTitle')}
          body={t('journalLock.lockedBannerBody')}
          action={{
            label: t('journalLock.unlock'),
            onPress: () => router.push('/journal-security'),
          }}
        />
      ) : null}
      <ListItem
        icon={ShieldCheck}
        title={t('journalLock.title')}
        {...(lockValue ? { value: lockValue } : {})}
        onPress={() => router.push('/journal-security')}
      />

      {entries.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title={t('journal.emptyTitle')}
          body={t('journal.emptyBody')}
          action={{ label: t('journal.newEntry'), onPress: openNew }}
        />
      ) : (
        <>
          <Button label={t('journal.newEntry')} icon={Plus} onPress={openNew} />
          <View>
            {entries.map(([id, entry], i) => {
              const [y, m, d] = entry.entryDate.split('-').map(Number);
              const date = new Date(y!, m! - 1, d).toLocaleDateString(i18n.language, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              const title = entry.title ?? t('journal.untitled');
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={t('journal.rowA11y', { date, title, text: entry.body })}
                  accessibilityHint={t('journal.openHint')}
                  onPress={() => router.push({ pathname: '/journal-entry', params: { id } })}
                  style={{
                    minHeight: touchTarget,
                    paddingVertical: spacing.sm,
                    gap: spacing.xxs,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: colors.border,
                  }}
                >
                  <Text variant="label" tone="secondary">
                    {date}
                  </Text>
                  {entry.title ? <Text variant="bodyStrong">{entry.title}</Text> : null}
                  <Text variant="body" numberOfLines={3}>
                    {entry.body}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}
