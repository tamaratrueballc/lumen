import { View } from 'react-native';
import { BottomTabBar, Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { BookOpen, BookText, Headphones, Heart, House, type LucideIcon } from 'lucide-react-native';
import { icon as iconTokens, typography } from '@lumen/ui-tokens';
import { MiniPlayer } from '@/features/listen/MiniPlayer';
import { useTheme } from '@/theme/ThemeProvider';

const TABS: readonly {
  name: string;
  labelKey: `tabs.${'today' | 'bible' | 'study' | 'listen' | 'myFaith'}`;
  icon: LucideIcon;
}[] = [
  { name: 'today', labelKey: 'tabs.today', icon: House },
  { name: 'bible', labelKey: 'tabs.bible', icon: BookText },
  { name: 'study', labelKey: 'tabs.study', icon: BookOpen },
  { name: 'listen', labelKey: 'tabs.listen', icon: Headphones },
  { name: 'my-faith', labelKey: 'tabs.myFaith', icon: Heart },
];

export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors, reduceMotion } = useTheme();
  return (
    <Tabs
      // The mini player sits on top of the tab bar on every tab.
      tabBar={(props) => (
        <View style={{ backgroundColor: colors.background }} accessibilityLabel={t('a11y.tabBar')}>
          <MiniPlayer />
          <BottomTabBar {...props} />
        </View>
      )}
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : 'fade',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          minHeight: 56,
        },
        tabBarLabelStyle: { fontFamily: typography.label.fontFamily, fontSize: 12 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {TABS.map(({ name, labelKey, icon: Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: t(labelKey),
            tabBarAccessibilityLabel: t(labelKey),
            tabBarIcon: ({ color }) => (
              <Icon color={color} size={iconTokens.size} strokeWidth={iconTokens.strokeWidth} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
