import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FileQuestion, Lock } from 'lucide-react-native';
import { spacing } from '@lumen/ui-tokens';
import { Button, EmptyState, Screen, StackHeader, Text, TextField } from '@/components';
import { useSession } from '@/features/account/auth';
import {
  JOURNAL_BODY_MAX,
  JOURNAL_TITLE_MAX,
  useJournalStore,
} from '@/features/journal/journal-store';
import { useTheme } from '@/theme/ThemeProvider';

/** Write a new journal entry (no id) or change or delete one. */
export default function JournalEntryScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useJournalStore((s) => (id ? s.entries[id] : undefined));
  const saveEntry = useJournalStore((s) => s.saveEntry);
  const deleteEntry = useJournalStore((s) => s.deleteEntry);
  const { session } = useSession();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (id && (!existing || existing.deleted)) {
    return (
      <Screen edges={[]}>
        <StackHeader title={t('journal.editTitle')} />
        <EmptyState
          icon={FileQuestion}
          title={t('journal.notFoundTitle')}
          action={{ label: t('common.back'), onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const save = () => {
    saveEntry(id ?? null, title, body);
    router.back();
  };
  const remove = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    if (id) deleteEntry(id);
    router.back();
  };

  return (
    <Screen edges={[]}>
      <StackHeader title={existing ? t('journal.editTitle') : t('journal.newEntry')} />
      <TextField
        label={t('journal.titleLabel')}
        value={title}
        onChangeText={setTitle}
        placeholder={t('journal.titlePlaceholder')}
        maxLength={JOURNAL_TITLE_MAX}
      />
      <TextField
        label={t('journal.bodyLabel')}
        value={body}
        onChangeText={(v) => {
          setBody(v);
          setConfirmDelete(false);
        }}
        placeholder={t('journal.bodyPlaceholder')}
        multiline
        maxLength={JOURNAL_BODY_MAX}
        autoFocus={!existing}
        hint={t('journal.count', { count: body.length, max: JOURNAL_BODY_MAX })}
      />
      <View accessible style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <Lock color={colors.primary} size={20} strokeWidth={1.75} />
        <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
          {session ? t('journal.privacySignedIn') : t('journal.privacyDevice')}
        </Text>
      </View>
      <Button label={t('journal.save')} onPress={save} disabled={!body.trim() && !existing} />
      {existing ? (
        <Button
          label={confirmDelete ? t('journal.confirmDelete') : t('journal.delete')}
          variant={confirmDelete ? 'destructive' : 'ghost'}
          onPress={remove}
        />
      ) : null}
    </Screen>
  );
}
