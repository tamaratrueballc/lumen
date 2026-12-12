import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BookOpen, SearchX } from 'lucide-react-native';
import { formatReference, parseReference, type SearchHit, type SearchScope } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import {
  Chip,
  EmptyState,
  ListItem,
  Screen,
  SkeletonGroup,
  StackHeader,
  Text,
  TextField,
} from '@/components';
import { useReaderStore } from '@/features/bible/reader-store';
import { getManifest, searchTranslation, useReaderTranslation } from '@/features/bible/text';
import { useTheme } from '@/theme/ThemeProvider';

const SCOPES: readonly SearchScope[] = ['all', 'OT', 'NT'];
const MIN_LENGTH = 2;

/** Word search in the current translation, plus "go to" for typed references (John 3:16). */
export default function BibleSearch() {
  const { t } = useTranslation();
  const { code } = useReaderTranslation();
  const goTo = useReaderStore((s) => s.goTo);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [found, setFound] = useState<{
    key: string;
    hits: SearchHit[];
    truncated: boolean;
  } | null>(null);

  const trimmed = query.trim();
  const parsed = trimmed ? parseReference(trimmed) : null;
  const reference = parsed?.ok ? parsed.reference : null;
  const referenceExists =
    reference &&
    getManifest(code)
      ?.books.find((b) => b.code === reference.book)
      ?.chapters.includes(reference.startChapter);

  const searchable = trimmed.length >= MIN_LENGTH;
  const searchKey = `${code}|${scope}|${trimmed}`;
  const result = searchable && found?.key === searchKey ? found : null;
  const busy = searchable && !result;

  useEffect(() => {
    if (!searchable) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void searchTranslation(code, trimmed, { scope, limit: 200 }).then((r) => {
        if (!cancelled) setFound({ key: searchKey, ...r });
      });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchable, searchKey, trimmed, scope, code]);

  const open = (book: string, chapter: number, verse?: number) => {
    goTo({ book, chapter }, verse);
    router.navigate('/bible');
  };

  return (
    <Screen edges={[]}>
      <StackHeader title={t('bible.search')} />
      <TextField
        label={t('bible.searchLabel')}
        value={query}
        onChangeText={setQuery}
        placeholder={t('bible.searchPlaceholder')}
        autoFocus
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('bible.searchScope')}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}
      >
        {SCOPES.map((s) => (
          <Chip
            key={s}
            label={t(`bible.scopes.${s}`)}
            selected={scope === s}
            onPress={() => setScope(s)}
          />
        ))}
      </View>

      {reference && referenceExists ? (
        <ListItem
          icon={BookOpen}
          title={t('bible.goTo', { reference: formatReference(reference) })}
          onPress={() => open(reference.book, reference.startChapter, reference.startVerse)}
        />
      ) : null}

      {trimmed.length < MIN_LENGTH ? (
        <Text variant="body" tone="secondary">
          {t('bible.searchHelp', { code })}
        </Text>
      ) : busy && !result ? (
        <SkeletonGroup lines={4} label={t('bible.searching')} />
      ) : result && result.hits.length === 0 && !referenceExists ? (
        <EmptyState
          icon={SearchX}
          title={t('bible.noResultsTitle')}
          body={t('bible.noResultsBody', { code })}
        />
      ) : result ? (
        <View style={{ gap: spacing.xxs }}>
          <Text variant="caption" tone="secondary" accessibilityLiveRegion="polite">
            {result.truncated
              ? t('bible.resultsTruncated', { count: result.hits.length, code })
              : t('bible.resultsCount', { count: result.hits.length, code })}
          </Text>
          {result.hits.map((hit) => (
            <Hit key={`${hit.book}.${hit.chapter}.${hit.verse}`} hit={hit} onPress={open} />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function Hit({
  hit,
  onPress,
}: {
  hit: SearchHit;
  onPress: (book: string, chapter: number, verse: number) => void;
}) {
  const { colors } = useTheme();
  const reference = formatReference({
    book: hit.book,
    startChapter: hit.chapter,
    startVerse: hit.verse,
    endChapter: hit.chapter,
    endVerse: hit.verse,
  });
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const [start, end] of hit.matches) {
    if (start < at) continue;
    if (start > at) parts.push(hit.text.slice(at, start));
    parts.push(
      <Text key={start} variant="editorial" style={{ fontFamily: 'Newsreader_600SemiBold' }}>
        {hit.text.slice(start, end)}
      </Text>,
    );
    at = end;
  }
  parts.push(hit.text.slice(at));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${reference}. ${hit.text}`}
      onPress={() => onPress(hit.book, hit.chapter, hit.verse)}
      style={({ pressed }) => ({
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        gap: spacing.xxs,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text variant="label" tone="brand">
        {reference}
      </Text>
      <Text variant="editorial" accessibilityLanguage="en">
        {parts}
      </Text>
    </Pressable>
  );
}
