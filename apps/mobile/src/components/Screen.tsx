import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { spacing } from '@lumen/ui-tokens';
import { useIsOffline } from '@/lib/network';
import { useTheme } from '@/theme/ThemeProvider';
import { Banner } from './Banner';
import { Text } from './Text';

export interface ScreenProps {
  title?: string;
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
}

/** Standard screen frame: background, safe area, title, offline banner. */
export function Screen({ title, children, scroll = true, edges = ['top'] }: ScreenProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const offline = useIsOffline();
  const content = (
    <View style={{ gap: spacing.lg, padding: spacing.lg }}>
      {title ? <Text variant="title">{title}</Text> : null}
      {offline ? (
        <Banner tone="offline" title={t('states.offlineTitle')} body={t('states.offlineBody')} />
      ) : null}
      {children}
    </View>
  );
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: colors.background }}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled">{content}</ScrollView> : content}
    </SafeAreaView>
  );
}
