import { View } from 'react-native';
import { CircleAlert, Info, WifiOff, type LucideIcon } from 'lucide-react-native';
import { icon as iconTokens, radii, spacing } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from './Button';
import { Text } from './Text';

export type BannerTone = 'info' | 'warning' | 'error' | 'offline';

export interface BannerProps {
  title: string;
  body?: string;
  tone?: BannerTone;
  action?: { label: string; onPress: () => void };
}

const ICONS: Record<BannerTone, LucideIcon> = {
  info: Info,
  warning: CircleAlert,
  error: CircleAlert,
  offline: WifiOff,
};

export function Banner({ title, body, tone = 'info', action }: BannerProps) {
  const { colors } = useTheme();
  const Icon = ICONS[tone];
  const accent =
    tone === 'error' ? colors.error : tone === 'warning' ? colors.accent : colors.primary;
  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : 'summary'}
      style={{
        flexDirection: 'row',
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.card,
        backgroundColor: colors.surfaceSecondary,
        borderLeftWidth: 4,
        borderLeftColor: accent,
      }}
    >
      <Icon color={accent} size={iconTokens.size} strokeWidth={iconTokens.strokeWidth} />
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <Text variant="bodyStrong">{title}</Text>
        {body ? (
          <Text variant="caption" tone="secondary">
            {body}
          </Text>
        ) : null}
        {action ? (
          <Button label={action.label} onPress={action.onPress} variant="ghost" fullWidth={false} />
        ) : null}
      </View>
    </View>
  );
}
