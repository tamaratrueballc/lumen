import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Library } from 'lucide-react-native';
import {
  EDITORIAL_THEMES,
  itemsForTheme,
  type EditorialTheme,
  type IllustrationName,
} from '@lumen/core';
import { radii, spacing } from '@lumen/ui-tokens';
import { EmptyState, Screen, Text, Watercolor } from '@/components';
import { EDITORIAL, itemsOfKind } from '@/features/study/content';
import { EditorialList } from '@/features/study/EditorialList';
import { JourneyCard } from '@/features/journey/JourneyCard';
import { useTheme } from '@/theme/ThemeProvider';

const THEME_ART: Record<EditorialTheme, IllustrationName> = {
  peace: 'waters',
  trust: 'rock',
  forgiveness: 'tree',
  rest: 'shepherd',
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function Study() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const items = EDITORIAL.items;
  const themes = EDITORIAL_THEMES.filter((theme) => itemsForTheme(items, theme).length > 0);
  const introductions = itemsOfKind('introduction');
  const explanations = itemsOfKind('explanation');
  const devotionals = itemsOfKind('devotional');

  return (
    <Screen title={t('study.title')}>
      <Text variant="body" tone="secondary">
        {t('study.intro')}
      </Text>

      <Section title={t('journey.title')}>
        <JourneyCard />
      </Section>

      {items.length === 0 ? (
        <EmptyState icon={Library} title={t('study.emptyTitle')} body={t('study.emptyBody')} />
      ) : null}

      {themes.length ? (
        <Section title={t('study.themesTitle')}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {themes.map((key) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={t(`study.themes.${key}`)}
                accessibilityHint={t('study.themeHint')}
                onPress={() => router.push(`/theme/${key}`)}
                style={{ flexBasis: '47%', flexGrow: 1 }}
              >
                <Watercolor
                  name={THEME_ART[key]}
                  scrim={{ fade: colors.background }}
                  radius={radii.card}
                  style={{ minHeight: 120 }}
                >
                  <View style={{ flex: 1, justifyContent: 'flex-end', padding: spacing.md }}>
                    <Text variant="bodyStrong">{t(`study.themes.${key}`)}</Text>
                  </View>
                </Watercolor>
              </Pressable>
            ))}
          </View>
        </Section>
      ) : null}

      {introductions.length ? (
        <Section title={t('study.introductionsTitle')}>
          <EditorialList items={introductions} />
        </Section>
      ) : null}
      {explanations.length ? (
        <Section title={t('study.explanationsTitle')}>
          <EditorialList items={explanations} />
        </Section>
      ) : null}
      {devotionals.length ? (
        <Section title={t('study.devotionalsTitle')}>
          <EditorialList items={devotionals} />
        </Section>
      ) : null}
    </Screen>
  );
}
