import { View, type ViewProps } from 'react-native';
import { radii, spacing } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';

export interface CardProps extends ViewProps {
  tone?: 'surface' | 'secondary';
}

export function Card({ tone = 'surface', style, ...rest }: CardProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: tone === 'surface' ? colors.surface : colors.surfaceSecondary,
          borderRadius: radii.card,
          borderWidth: 1,
          borderColor: colors.border,
          padding: spacing.md,
          gap: spacing.sm,
        },
        style,
      ]}
      {...rest}
    />
  );
}
