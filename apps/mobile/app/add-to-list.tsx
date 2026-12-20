import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check, ListMusic, Plus } from 'lucide-react-native';
import {
  LIST_ITEMS_MAX,
  LISTS_MAX,
  listItemSchema,
  sameListItem,
  type ListItem,
} from '@lumen/core';
import { spacing, touchTarget } from '@lumen/ui-tokens';
import { Button, EmptyState, Screen, StackHeader, Text, TextField } from '@/components';
import { findTrack } from '@/features/listen/player';
import { verseReference } from '@/features/lists/items';
import { activeLists, useListsStore } from '@/features/lists/lists-store';
import { useTheme } from '@/theme/ThemeProvider';

/** The song or verse to add, from the route's parameters; null if they are not valid. */
function itemFromParams(p: Record<string, string | undefined>): ListItem | null {
  const n = (v: string | undefined) => (v === undefined ? undefined : Number(v));
  const parsed = listItemSchema.safeParse(
    p.kind === 'song'
      ? { kind: 'song', id: p.id }
      : {
          kind: 'verse',
          book: p.book,
          chapter: n(p.chapter),
          verse: n(p.verse),
          ...(p.endVerse ? { endVerse: n(p.endVerse) } : {}),
        },
  );
  return parsed.success ? parsed.data : null;
}

/** Adds a song or a verse to one of my lists, or to a new one (D-37). */
export default function AddToList() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const params = useLocalSearchParams<Record<string, string>>();
  const item = itemFromParams(params);
  const lists = activeLists(useListsStore((s) => s.lists));
  const { createList, toggleItem } = useListsStore.getState();
  const [name, setName] = useState('');

  if (!item) {
    return (
      <Screen edges={[]}>
        <StackHeader title={t('lists.addTitle')} />
        <EmptyState icon={ListMusic} title={t('lists.notFoundTitle')} />
      </Screen>
    );
  }
  const what =
    item.kind === 'verse' ? verseReference(item) : (findTrack(item.id)?.title ?? item.id);
  const create = () => {
    const id = createList(name);
    if (!id) return;
    toggleItem(id, item);
    setName('');
  };

  return (
    <Screen edges={[]}>
      <StackHeader title={t('lists.addTitle')} />
      <View style={{ gap: spacing.xxs }}>
        <Text variant="heading">{what}</Text>
        <Text variant="caption" tone="secondary">
          {t('lists.addHint')}
        </Text>
      </View>

      {lists.length > 0 ? (
        <View accessibilityRole="list">
          {lists.map(([id, list]) => {
            const inList = list.items.some((i) => sameListItem(i, item));
            const full = !inList && list.items.length >= LIST_ITEMS_MAX;
            return (
              <Pressable
                key={id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: inList, disabled: full }}
                accessibilityLabel={list.name}
                accessibilityHint={full ? t('lists.full') : undefined}
                disabled={full}
                onPress={() => toggleItem(id, item)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  minHeight: touchTarget,
                  paddingVertical: spacing.xs,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                  opacity: pressed || full ? 0.6 : 1,
                })}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    borderWidth: 2,
                    borderColor: colors.primary,
                    backgroundColor: inList ? colors.primary : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {inList ? <Check color={colors.onPrimary} size={18} strokeWidth={2.5} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="body">{list.name}</Text>
                  <Text variant="caption" tone="secondary">
                    {full ? t('lists.full') : inList ? t('lists.inList') : t('lists.notInList')}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {lists.length < LISTS_MAX ? (
        <View style={{ gap: spacing.sm }}>
          <TextField
            label={t('lists.newName')}
            placeholder={t('lists.newNameHint')}
            value={name}
            onChangeText={setName}
            maxLength={60}
            returnKeyType="done"
            onSubmitEditing={create}
          />
          <Button
            label={t('lists.createAndAdd')}
            icon={Plus}
            variant="secondary"
            disabled={!name.trim()}
            onPress={create}
          />
        </View>
      ) : (
        <Text variant="caption" tone="secondary">
          {t('lists.tooMany')}
        </Text>
      )}
    </Screen>
  );
}
