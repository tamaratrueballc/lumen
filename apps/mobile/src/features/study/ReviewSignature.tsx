import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, Clock } from 'lucide-react-native';
import type { EditorialItem } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Card, Text } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * The line under each text saying who stands behind it. It only ever states what happened:
 * waiting for review, reviewed and approved, or edited and approved — with the date.
 */
export function ReviewSignature({
  item,
}: {
  item: Pick<
    EditorialItem,
    'reviewedAt' | 'pending' | 'reviewer' | 'review' | 'aiDrafted' | 'author'
  >;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const date = item.reviewedAt
    ? new Date(`${item.reviewedAt}T12:00:00Z`).toLocaleDateString(i18n.language, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';
  const line = item.pending
    ? t('article.signature.pending', { reviewer: item.reviewer })
    : t(`article.signature.${item.review}`, { reviewer: item.reviewer, date });
  const origin = item.aiDrafted
    ? t('article.signature.aiOrigin')
    : t('article.signature.writtenBy', { author: item.author });
  const Icon = item.pending ? Clock : BadgeCheck;

  return (
    <Card tone="secondary" style={{ gap: spacing.xs }}>
      <View accessible style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <Icon color={colors.primary} size={22} strokeWidth={1.75} />
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <Text variant="bodyStrong">{line}</Text>
          <Text variant="caption" tone="secondary">
            {origin}
          </Text>
        </View>
      </View>
    </Card>
  );
}
