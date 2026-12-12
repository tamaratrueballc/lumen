import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FileQuestion, Lock } from 'lucide-react-native';
import { formatReference } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Button, EmptyState, Screen, StackHeader, Text, TextField } from '@/components';
import { useSession } from '@/features/account/auth';
import { NOTE_MAX_LENGTH, useNotesStore, useVerseNote } from '@/features/bible/notes-store';
import { useReaderTranslation, verseText } from '@/features/bible/text';
import { useTheme } from '@/theme/ThemeProvider';

/** Write, change or delete a private note on one verse. */
export default function NoteScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ book: string; chapter: string; verse: string }>();
  const book = params.book ?? '';
  const chapter = Number(params.chapter);
  const verse = Number(params.verse);
  const valid = /^[A-Z0-9]{3}$/.test(book) && chapter > 0 && verse > 0;
  const existing = useVerseNote(book, chapter, valid ? verse : null);
  const saveNote = useNotesStore((s) => s.saveNote);
  const { session } = useSession();
  const { code } = useReaderTranslation();
  const [body, setBody] = useState(existing?.body ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!valid) {
    return (
      <Screen edges={[]}>
        <StackHeader title={t('notes.title')} />
        <EmptyState
          icon={FileQuestion}
          title={t('notes.notFoundTitle')}
          action={{ label: t('common.back'), onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const reference = formatReference({
    book,
    startChapter: chapter,
    startVerse: verse,
    endChapter: chapter,
    endVerse: verse,
  });
  const text = verseText(code, book, chapter, verse);
  const save = () => {
    saveNote(book, chapter, verse, body);
    router.back();
  };
  const remove = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    saveNote(book, chapter, verse, '');
    router.back();
  };

  return (
    <Screen edges={[]}>
      <StackHeader title={t('notes.titleFor', { reference })} />

      {text ? (
        <View style={{ gap: spacing.xxs }}>
          <Text variant="editorial" accessibilityLanguage="en">
            {t('today.quotedVerse', { text })}
          </Text>
          <Text variant="label" tone="secondary">
            {t('common.pair', { first: reference, second: code })}
          </Text>
        </View>
      ) : null}

      <TextField
        label={t('notes.label')}
        value={body}
        onChangeText={(v) => {
          setBody(v);
          setConfirmDelete(false);
        }}
        placeholder={t('notes.placeholder')}
        multiline
        maxLength={NOTE_MAX_LENGTH}
        autoFocus={!existing}
        hint={t('notes.count', { count: body.length, max: NOTE_MAX_LENGTH })}
      />

      <View accessible style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <Lock color={colors.primary} size={20} strokeWidth={1.75} />
        <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
          {session ? t('notes.privacySignedIn') : t('notes.privacyDevice')}
        </Text>
      </View>

      <Button label={t('notes.save')} onPress={save} disabled={!body.trim() && !existing} />
      {existing ? (
        <Button
          label={confirmDelete ? t('notes.confirmDelete') : t('notes.delete')}
          variant={confirmDelete ? 'destructive' : 'ghost'}
          onPress={remove}
        />
      ) : null}
    </Screen>
  );
}
