import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FileQuestion } from 'lucide-react-native';
import { isLegalDocumentKey, LEGAL_DOCUMENTS } from '@lumen/i18n';
import { spacing } from '@lumen/ui-tokens';
import { EmptyState, Screen, StackHeader, Text } from '@/components';

/** Terms of Use and Privacy Policy, bundled with the app so they can be read offline. */
export default function LegalDocumentScreen() {
  const { t } = useTranslation();
  const { document } = useLocalSearchParams<{ document: string }>();

  if (!isLegalDocumentKey(document)) {
    return (
      <Screen edges={[]}>
        <StackHeader title={t('legal.title')} />
        <EmptyState
          icon={FileQuestion}
          title={t('legal.notFoundTitle')}
          body={t('legal.notFoundBody')}
          action={{ label: t('common.back'), onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const doc = LEGAL_DOCUMENTS[document];
  return (
    <Screen edges={[]}>
      <StackHeader title={doc.title} />
      <Text variant="caption" tone="secondary">
        {t('legal.versionLine', { updated: doc.updated, version: doc.version })}
      </Text>
      {doc.sections.map((section) => (
        <View key={section.heading} style={{ gap: spacing.sm }}>
          <Text variant="heading" accessibilityRole="header">
            {section.heading}
          </Text>
          {section.body.map((line) =>
            line.startsWith('- ') ? (
              <View key={line} style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Text variant="body" importantForAccessibility="no" accessibilityElementsHidden>
                  {t('legal.bullet')}
                </Text>
                <Text variant="body" style={{ flex: 1 }}>
                  {line.slice(2)}
                </Text>
              </View>
            ) : (
              <Text key={line} variant="body">
                {line}
              </Text>
            ),
          )}
        </View>
      ))}
    </Screen>
  );
}
