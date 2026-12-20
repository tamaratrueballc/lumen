import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ListMusic } from 'lucide-react-native';
import { LISTS_MAX } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import {
  Banner,
  Button,
  EmptyState,
  ListItem,
  Screen,
  StackHeader,
  Text,
  TextField,
} from '@/components';
import { countItems } from '@/features/lists/items';
import { activeLists, useListsStore } from '@/features/lists/lists-store';

/** My lists (D-37): songs and verses in an order of one's own. */
export default function Lists() {
  const { t } = useTranslation();
  const lists = activeLists(useListsStore((s) => s.lists));
  const createList = useListsStore((s) => s.createList);
  const [name, setName] = useState('');
  const full = lists.length >= LISTS_MAX;
  const create = () => {
    const id = createList(name);
    if (!id) return;
    setName('');
    router.push(`/lists/${id}`);
  };

  return (
    <Screen edges={[]}>
      <StackHeader title={t('lists.title')} />
      <Text variant="body" tone="secondary">
        {t('lists.intro')}
      </Text>

      {full ? (
        <Banner tone="info" title={t('lists.tooMany')} />
      ) : (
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
          <Button label={t('lists.create')} disabled={!name.trim()} onPress={create} />
        </View>
      )}

      {lists.length === 0 ? (
        <EmptyState icon={ListMusic} title={t('lists.emptyTitle')} body={t('lists.emptyBody')} />
      ) : (
        <View>
          {lists.map(([id, list]) => {
            const { songs, verses } = countItems(list.items);
            return (
              <ListItem
                key={id}
                icon={ListMusic}
                title={list.name}
                subtitle={t('lists.summary', {
                  songs: t('lists.songs', { count: songs }),
                  verses: t('lists.verses', { count: verses }),
                })}
                accessibilityHint={t('lists.openHint')}
                onPress={() => router.push(`/lists/${id}`)}
              />
            );
          })}
        </View>
      )}
    </Screen>
  );
}
