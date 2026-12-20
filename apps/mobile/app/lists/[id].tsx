import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, ListMusic, Music, Play, Trash2, X } from 'lucide-react-native';
import type { ListItem as Item, MusicTrack, VerseListItem } from '@lumen/core';
import { spacing, touchTarget } from '@lumen/ui-tokens';
import {
  Banner,
  Button,
  Card,
  EmptyState,
  IconButton,
  ListItem,
  Screen,
  StackHeader,
  Text,
  TextField,
} from '@/components';
import { useReaderStore } from '@/features/bible/reader-store';
import { useReaderTranslation } from '@/features/bible/text';
import { findTrack, playQueue } from '@/features/listen/player';
import { useServerSongsStore } from '@/features/listen/server-songs';
import { verseItemText, verseReference } from '@/features/lists/items';
import { useListsStore } from '@/features/lists/lists-store';
import { SUBSCRIBE_HREF, useCanPlay } from '@/features/paywall/access';
import { useTheme } from '@/theme/ThemeProvider';

/** One list: play its songs in order, open its verses, change the order. */
export default function ListScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const list = useListsStore((s) => (s.lists[id] && !s.lists[id].deleted ? s.lists[id] : null));
  const { renameList, deleteList, removeItem, moveItem } = useListsStore.getState();
  // Re-render when the server's songs arrive, so their titles show.
  useServerSongsStore((s) => s.tracks);
  const canPlay = useCanPlay();
  const { code } = useReaderTranslation();
  const goTo = useReaderStore((s) => s.goTo);
  const [name, setName] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  if (!list) {
    return (
      <Screen edges={[]}>
        <StackHeader title={t('lists.title')} />
        <EmptyState
          icon={ListMusic}
          title={t('lists.notFoundTitle')}
          action={{ label: t('lists.backToLists'), onPress: () => router.replace('/lists') }}
        />
      </Screen>
    );
  }

  const songs = list.items.flatMap((i) => {
    const track = i.kind === 'song' ? findTrack(i.id) : undefined;
    return track ? [track] : [];
  });
  const playable = songs.filter((s) => canPlay(s));
  const playFrom = (track: MusicTrack) => {
    if (!canPlay(track)) {
      router.push(`${SUBSCRIBE_HREF}?song=${encodeURIComponent(track.id)}`);
      return;
    }
    void playQueue(list.name, playable, playable.indexOf(track));
    router.push('/player');
  };
  const openVerse = (item: VerseListItem) => {
    goTo({ book: item.book, chapter: item.chapter }, item.verse);
    router.navigate('/bible');
  };
  const label = (item: Item) =>
    item.kind === 'verse'
      ? verseReference(item)
      : (findTrack(item.id)?.title ?? t('lists.songGone'));

  return (
    <Screen edges={[]}>
      <StackHeader title={list.name} />

      <TextField
        label={t('lists.name')}
        value={name ?? list.name}
        onChangeText={setName}
        maxLength={60}
        onEndEditing={() => {
          if (name !== null) renameList(id, name);
          setName(null);
        }}
      />

      {songs.length > 0 ? (
        playable.length > 0 ? (
          <Button label={t('lists.playSongs')} icon={Play} onPress={() => playFrom(playable[0]!)} />
        ) : (
          <Banner tone="info" title={t('lists.noPlayableSongs')} />
        )
      ) : null}

      {list.items.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title={t('lists.itemsEmptyTitle')}
          body={t('lists.itemsEmptyBody')}
        />
      ) : (
        <View>
          {list.items.map((item, index) => (
            <ItemRow
              key={item.kind === 'song' ? `s:${item.id}` : `v:${verseReference(item)}`}
              item={item}
              label={label(item)}
              code={code}
              first={index === 0}
              last={index === list.items.length - 1}
              locked={item.kind === 'song' && !!findTrack(item.id) && !canPlay(findTrack(item.id)!)}
              onOpen={() => {
                if (item.kind === 'verse') openVerse(item);
                else {
                  const track = findTrack(item.id);
                  if (track) playFrom(track);
                }
              }}
              onMove={(by) => moveItem(id, index, by)}
              onRemove={() => removeItem(id, index)}
            />
          ))}
        </View>
      )}

      {confirming ? (
        <Card>
          <Text variant="body">{t('lists.deleteConfirm', { name: list.name })}</Text>
          <Button
            label={t('lists.deleteYes')}
            variant="destructive"
            onPress={() => {
              deleteList(id);
              router.replace('/lists');
            }}
          />
          <Button
            label={t('lists.cancel')}
            variant="secondary"
            onPress={() => setConfirming(false)}
          />
        </Card>
      ) : (
        <ListItem
          icon={Trash2}
          title={t('lists.deleteList')}
          tone="destructive"
          onPress={() => setConfirming(true)}
        />
      )}
    </Screen>
  );
}

function ItemRow({
  item,
  label,
  code,
  first,
  last,
  locked,
  onOpen,
  onMove,
  onRemove,
}: {
  item: Item;
  label: string;
  code: string;
  first: boolean;
  last: boolean;
  locked: boolean;
  onOpen: () => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const track = item.kind === 'song' ? findTrack(item.id) : undefined;
  const text = item.kind === 'verse' ? verseItemText(code, item) : null;
  const secondary =
    item.kind === 'verse'
      ? (text ?? t('favorites.notInTranslation', { code }))
      : track
        ? [track.artist, locked ? t('plus.badge') : null].filter(Boolean).join(' · ')
        : null;
  return (
    <View
      style={{
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingVertical: spacing.xs,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[label, secondary].filter(Boolean).join('. ')}
        accessibilityHint={
          item.kind === 'verse'
            ? t('lists.verseHint')
            : locked
              ? t('plus.lockedHint')
              : t('lists.songHint')
        }
        disabled={item.kind === 'song' && !track}
        onPress={onOpen}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          minHeight: touchTarget,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        {item.kind === 'song' ? (
          <Music color={colors.primary} size={22} strokeWidth={1.75} />
        ) : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Text
            variant="bodyStrong"
            tone={item.kind === 'song' && !track ? 'secondary' : undefined}
          >
            {label}
          </Text>
          {secondary ? (
            <Text
              variant={item.kind === 'verse' ? 'editorial' : 'caption'}
              tone={item.kind === 'verse' ? undefined : 'secondary'}
              accessibilityLanguage={item.kind === 'verse' && text ? 'en' : undefined}
              numberOfLines={item.kind === 'verse' ? 4 : 1}
            >
              {item.kind === 'verse' && text ? t('today.quotedVerse', { text }) : secondary}
            </Text>
          ) : null}
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xs }}>
        {!first ? (
          <IconButton
            icon={ArrowUp}
            accessibilityLabel={t('lists.moveUp', { item: label })}
            onPress={() => onMove(-1)}
          />
        ) : null}
        {!last ? (
          <IconButton
            icon={ArrowDown}
            accessibilityLabel={t('lists.moveDown', { item: label })}
            onPress={() => onMove(1)}
          />
        ) : null}
        <IconButton
          icon={X}
          accessibilityLabel={t('lists.remove', { item: label })}
          onPress={onRemove}
        />
      </View>
    </View>
  );
}
