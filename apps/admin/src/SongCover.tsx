import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  ILLUSTRATIONS,
  isIllustration,
  passageFromRow,
  songIllustration,
  type IllustrationName,
} from '@lumen/core';
import { radii, spacing } from '@lumen/ui-tokens';
import type { Song, SongPassage } from './api';
import { Card, Text, colors } from './ui';

const SIZE = 96;

/**
 * The song's cover (D-43): one of LUMEN's watercolours, or "Automatic", which lets the app
 * choose from the psalm the song sings.
 */
export function SongCover({
  song,
  passages,
  disabled,
  onChange,
}: {
  song: Song;
  passages: SongPassage[];
  disabled: boolean;
  onChange: (illustration: IllustrationName | null) => void;
}) {
  const { t } = useTranslation();
  const say = t as unknown as (key: string) => string;
  const chosen = isIllustration(song.illustration) ? song.illustration : null;
  const first = passages[0] ? passageFromRow(passages[0]) : undefined;
  const automatic = songIllustration({ id: song.id, ...(first ? { passage: first } : {}) });

  const option = (value: IllustrationName | null, picture: IllustrationName, label: string) => {
    const selected = value === chosen;
    return (
      <Pressable
        key={value ?? 'auto'}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled }}
        accessibilityLabel={label}
        disabled={disabled}
        onPress={() => onChange(value)}
        style={{ width: SIZE, gap: 4, opacity: disabled ? 0.6 : 1 }}
      >
        <View
          style={{
            width: SIZE,
            height: SIZE,
            borderRadius: radii.control,
            overflow: 'hidden',
            borderWidth: 3,
            borderColor: selected ? colors.primary : 'transparent',
          }}
        >
          <Image
            source={{ uri: `/illustrations/${picture}.jpg` }}
            style={{ width: '100%', height: '100%' }}
          />
        </View>
        <Text size={14} bold={selected} tone={selected ? 'primary' : 'secondary'}>
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <Card title={t('admin.coverTitle')}>
      <Text tone="secondary">{t('admin.coverHelp')}</Text>
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}
      >
        {option(null, automatic, t('admin.coverAuto'))}
        {ILLUSTRATIONS.map((name) => option(name, name, say(`admin.cover.${name}`)))}
      </View>
    </Card>
  );
}
