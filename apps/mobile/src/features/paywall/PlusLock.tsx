import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react-native';
import { icon as iconTokens, spacing } from '@lumen/ui-tokens';
import { Button, Card, Text } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';
import { SUBSCRIBE_HREF } from './access';

/** Shown in place of content that comes with LUMEN Plus; never a dead end. */
export function PlusLock({ title, body }: { title: string; body: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <Lock
          size={iconTokens.size}
          strokeWidth={iconTokens.strokeWidth}
          color={colors.primary}
          accessibilityElementsHidden
        />
        <Text variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
          {title}
        </Text>
      </View>
      <Text variant="body" tone="secondary">
        {body}
      </Text>
      <Button label={t('plus.see')} onPress={() => router.push(SUBSCRIBE_HREF)} />
    </Card>
  );
}
