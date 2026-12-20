import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BadgeCheck } from 'lucide-react-native';
import type { EditorialItem } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Card, Text } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * The line under a text saying who stands behind it. It only ever states what happened:
 * the named author of a text a person wrote, and a review only when one really took place.
 * Since D-40 texts are published without a human approval step and, at the owner’s request,
 * no “drafted with AI” line is shown: when there is nothing true to say, nothing is shown.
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
  if (item.pending) return null;
  const date = item.reviewedAt
    ? new Date(`${item.reviewedAt}T12:00:00Z`).toLocaleDateString(i18n.language, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';
  const reviewed =
    item.reviewer && date
      ? t(`article.signature.${item.review}`, { reviewer: item.reviewer, date })
      : null;
  const writtenBy =
    item.aiDrafted || !item.author.trim()
      ? null
      : t('article.signature.writtenBy', { author: item.author });
  if (!reviewed && !writtenBy) return null;

  return (
    <Card tone="secondary" style={{ gap: spacing.xs }}>
      <View accessible style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <BadgeCheck color={colors.primary} size={22} strokeWidth={1.75} />
        <View style={{ flex: 1, gap: spacing.xxs }}>
          {reviewed ? <Text variant="bodyStrong">{reviewed}</Text> : null}
          {writtenBy ? (
            <Text
              variant={reviewed ? 'caption' : 'bodyStrong'}
              tone={reviewed ? 'secondary' : 'primary'}
            >
              {writtenBy}
            </Text>
          ) : null}
        </View>
      </View>
    </Card>
  );
}
