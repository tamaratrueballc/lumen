import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Lock, NotebookPen } from 'lucide-react-native';
import { formatReference, parseVerseKey } from '@lumen/core';
import { spacing, touchTarget } from '@lumen/ui-tokens';
import { EmptyState, Screen, StackHeader, Text } from '@/components';
import { useSession } from '@/features/account/auth';
import { activeEntries } from '@/features/bible/annotations-store';
import { useNotesStore } from '@/features/bible/notes-store';
import { useTheme } from '@/theme/ThemeProvider';

/** All the user's private notes, newest first. */
export default function NotesScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { session } = useSession();
  const notes = activeEntries(useNotesStore((s) => s.notes));

  return (
    <Screen edges={[]}>
      <StackHeader title={t('notes.title')} />
      <View accessible style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <Lock color={colors.primary} size={20} strokeWidth={1.75} />
        <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
          {session ? t('notes.privacySignedIn') : t('notes.privacyDevice')}
        </Text>
      </View>

      {notes.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title={t('notes.emptyTitle')}
          body={t('notes.emptyBody')}
          action={{ label: t('notes.openBible'), onPress: () => router.navigate('/bible') }}
        />
      ) : (
        <View>
          {notes.map(([key, note], i) => {
            const ref = parseVerseKey(key);
            if (!ref) return null;
            const reference = formatReference({
              book: ref.book,
              startChapter: ref.chapter,
              startVerse: ref.verse,
              endChapter: ref.chapter,
              endVerse: ref.verse,
            });
            const date = new Date(note.updatedAt).toLocaleDateString(i18n.language, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={t('notes.rowA11y', { reference, date, text: note.body })}
                accessibilityHint={t('notes.openHint')}
                onPress={() =>
                  router.push({
                    pathname: '/note',
                    params: {
                      book: ref.book,
                      chapter: String(ref.chapter),
                      verse: String(ref.verse),
                    },
                  })
                }
                style={{
                  minHeight: touchTarget,
                  paddingVertical: spacing.sm,
                  gap: spacing.xxs,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: colors.border,
                }}
              >
                <Text variant="label" tone="secondary">
                  {t('common.pair', { first: reference, second: date })}
                </Text>
                <Text variant="body" numberOfLines={3}>
                  {note.body}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
