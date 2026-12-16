import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ALargeSmall, ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react-native';
import {
  checkBookAvailability,
  firstChapterOf,
  formatReference,
  getBook,
  nextChapter,
  previousChapter,
} from '@lumen/core';
import { radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { Banner, Button, EmptyState, IconButton, Sheet, Text } from '@/components';
import { useAnnotationsStore } from '@/features/bible/annotations-store';
import { ChapterText } from '@/features/bible/ChapterText';
import { useNotesStore } from '@/features/bible/notes-store';
import { PassageSongs } from '@/features/listen/PassageSongs';
import { ChapterStudy } from '@/features/study/ChapterStudy';
import { ReadingSizeControl } from '@/features/bible/ReadingSizeControl';
import { useReaderStore } from '@/features/bible/reader-store';
import { getManifest, loadChapter, useReaderTranslation } from '@/features/bible/text';
import { TranslationNotice } from '@/features/bible/TranslationNotice';
import { TranslationSheet } from '@/features/bible/TranslationPicker';
import { VerseActionsSheet } from '@/features/bible/VerseActionsSheet';
import { useSettingsStore } from '@/lib/settings-store';
import { useTheme } from '@/theme/ThemeProvider';

/** The Bible reader: one chapter at a time, from the text inside the app (works offline). */
export default function Bible() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { code, chosen, substituted } = useReaderTranslation();
  const setTranslation = useSettingsStore((s) => s.setTranslation);
  const position = useReaderStore((s) => s.position);
  const focusVerse = useReaderStore((s) => s.focusVerse);
  const goTo = useReaderStore((s) => s.goTo);
  const clearFocus = useReaderStore((s) => s.clearFocus);
  const markRead = useReaderStore((s) => s.markRead);
  const highlights = useAnnotationsStore((s) => s.highlights);
  const notes = useNotesStore((s) => s.notes);
  // The selection belongs to one chapter: changing chapter drops it without an effect.
  const [selection, setSelection] = useState<{ at: string; verse: number } | null>(null);
  // A verse reached from search or an explanation is underlined, without opening the panel.
  const [mark, setMark] = useState<{ at: string; verse: number } | null>(null);
  const [sheet, setSheet] = useState<'translation' | 'size' | null>(null);
  const chapterTop = useRef(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const verseY = useRef(new Map<number, number>());

  const manifest = getManifest(code);
  const chapter = useMemo(
    () => loadChapter(code, position.book, position.chapter),
    [code, position.book, position.chapter],
  );
  const bookName = getBook(position.book)?.name ?? position.book;
  const title = formatReference({
    book: position.book,
    startChapter: position.chapter,
    endChapter: position.chapter,
  });
  const at = `${code}.${position.book}.${position.chapter}`;
  const selected = selection?.at === at ? selection.verse : null;
  const marked = mark?.at === at ? mark.verse : null;
  const setSelected = useCallback(
    (verse: number | null) => setSelection(verse === null ? null : { at, verse }),
    [at],
  );
  const prev = manifest ? previousChapter(manifest.books, position) : null;
  const next = manifest ? nextChapter(manifest.books, position) : null;

  useEffect(() => {
    verseY.current.clear();
    if (!focusVerse) scroll.current?.scrollTo({ y: 0, animated: false });
    if (chapter) markRead();
  }, [chapter, focusVerse, markRead]);

  const onVerseLayout = useCallback(
    (verse: number, y: number) => {
      verseY.current.set(verse, y);
      if (verse === focusVerse) {
        // Verse positions are measured inside the chapter text; wait one frame so the
        // chapter's own position is known too.
        requestAnimationFrame(() =>
          scroll.current?.scrollTo({
            y: Math.max(0, chapterTop.current + y - spacing.lg),
            animated: false,
          }),
        );
        setMark({ at, verse: focusVerse });
        clearFocus();
      }
    },
    [focusVerse, clearFocus, at],
  );

  const selectedText =
    selected !== null && chapter
      ? (chapter.v.find((v) => selected >= v.n && selected <= (v.e ?? v.n))?.t ?? null)
      : null;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header: book and chapter, translation, search, text size */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: spacing.lg,
          paddingRight: spacing.xs,
          paddingVertical: spacing.xs,
          gap: spacing.xxs,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityHint={t('bible.chooseBookHint')}
          onPress={() => router.push('/bible-books')}
          style={({ pressed }) => ({
            flexShrink: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xxs,
            minHeight: touchTarget,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>
            {title}
          </Text>
          <ChevronDown color={colors.textSecondary} size={20} strokeWidth={1.75} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('bible.translationButton', { code })}
          onPress={() => setSheet('translation')}
          style={({ pressed }) => ({
            minHeight: touchTarget,
            justifyContent: 'center',
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <View
            style={{
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xxs,
              borderRadius: radii.control,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
            }}
          >
            <Text variant="label">{code}</Text>
          </View>
        </Pressable>
        <IconButton
          icon={Search}
          accessibilityLabel={t('bible.search')}
          onPress={() => router.push('/bible-search')}
        />
        <IconButton
          icon={ALargeSmall}
          accessibilityLabel={t('settings.readingSize')}
          onPress={() => setSheet('size')}
        />
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <TranslationNotice />
        {substituted ? (
          <Banner
            title={t('bible.notOnDeviceTitle', { code: chosen })}
            body={t('bible.notOnDeviceBody', { code: chosen, fallback: code })}
          />
        ) : null}

        {chapter ? (
          <View onLayout={(e) => (chapterTop.current = e.nativeEvent.layout.y)}>
            <ChapterText
              book={position.book}
              chapter={chapter}
              highlights={highlights}
              notes={notes}
              selectedVerse={selected ?? marked}
              onSelectVerse={setSelected}
              onVerseLayout={onVerseLayout}
            />
          </View>
        ) : (
          <MissingChapter
            book={position.book}
            bookName={bookName}
            translation={code}
            onSwitch={(other) => setTranslation(other)}
            onGo={(at) => goTo(at)}
          />
        )}

        {chapter ? <ChapterStudy book={position.book} chapter={position.chapter} /> : null}
        {chapter ? <PassageSongs book={position.book} chapter={position.chapter} /> : null}

        {chapter ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            <View style={{ flex: 1 }}>
              {prev ? (
                <Button
                  label={t('bible.previousChapter')}
                  icon={ChevronLeft}
                  variant="secondary"
                  onPress={() => goTo(prev)}
                />
              ) : null}
            </View>
            <View style={{ flex: 1 }}>
              {next ? (
                <Button
                  label={t('bible.nextChapter')}
                  icon={ChevronRight}
                  variant="secondary"
                  onPress={() => goTo(next)}
                />
              ) : null}
            </View>
          </View>
        ) : null}

        <Text variant="caption" tone="secondary" style={{ textAlign: 'center' }}>
          {t(`bible.sourceLine.${code}` as 'bible.sourceLine.BSB')}
        </Text>
      </ScrollView>

      <VerseActionsSheet
        translation={code}
        book={position.book}
        chapter={position.chapter}
        verse={selected}
        text={selectedText}
        onClose={() => setSelected(null)}
      />
      <TranslationSheet visible={sheet === 'translation'} onClose={() => setSheet(null)} />
      <Sheet
        visible={sheet === 'size'}
        onClose={() => setSheet(null)}
        title={t('settings.readingSize')}
      >
        <ReadingSizeControl preview={false} />
      </Sheet>
    </SafeAreaView>
  );
}

/** Shown when the current book is not in the chosen translation (e.g. Tobit in the BSB). */
function MissingChapter({
  book,
  bookName,
  translation,
  onSwitch,
  onGo,
}: {
  book: string;
  bookName: string;
  translation: string;
  onSwitch: (code: string) => void;
  onGo: (at: { book: string; chapter: number }) => void;
}) {
  const { t } = useTranslation();
  const manifest = getManifest(translation);
  const others = new Map(
    (['BSB', 'WEB'] as const)
      .filter((c) => c !== translation)
      .map((c) => [c, new Set(getManifest(c)?.books.map((b) => b.code) ?? [])] as const),
  );
  const availability = checkBookAvailability(
    { book },
    new Set(manifest?.books.map((b) => b.code) ?? []),
    others,
  );
  const alternative = availability.available ? null : availability.alternatives[0];
  const inBook = manifest ? firstChapterOf(manifest.books, book) : null;
  return (
    <View style={{ gap: spacing.md }}>
      <EmptyState
        title={t('bible.notInTranslationTitle', { book: bookName, code: translation })}
        body={
          inBook !== null
            ? t('bible.chapterNotInTranslationBody')
            : t('bible.notInTranslationBody', { book: bookName })
        }
      />
      {alternative ? (
        <Button
          label={t('bible.readInTranslation', { code: alternative })}
          onPress={() => onSwitch(alternative)}
        />
      ) : null}
      {inBook !== null ? (
        <Button
          label={t('bible.goToChapter', {
            reference: formatReference({ book, startChapter: inBook, endChapter: inBook }),
          })}
          variant="secondary"
          onPress={() => onGo({ book, chapter: inBook })}
        />
      ) : (
        <Button
          label={t('bible.startAtGenesis')}
          variant="secondary"
          onPress={() => onGo({ book: 'GEN', chapter: 1 })}
        />
      )}
    </View>
  );
}
