import { Pressable } from 'react-native';
import { Check } from 'lucide-react-native';
import { icon as iconTokens, radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

/** Selectable pill. Selection is shown by colour *and* a check mark (not colour alone). */
export function Chip({ label, selected, onPress }: ChipProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: touchTarget,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.md,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.surfaceSecondary : colors.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {selected ? (
        <Check
          color={colors.primary}
          size={iconTokens.sizeSmall}
          strokeWidth={iconTokens.strokeWidth}
        />
      ) : null}
      <Text variant="label" tone={selected ? 'brand' : 'primary'}>
        {label}
      </Text>
    </Pressable>
  );
}
