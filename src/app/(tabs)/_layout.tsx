import { Redirect, useSegments } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/TabBar';
import { useSettingsStore } from '@/stores/settingsStore';
import { useTheme } from '@/theme';

/**
 * Tabs with our own floating bar, drawn per theme to match the aesthetic boards (components/TabBar.tsx).
 * The bar floats over the screens, so each tab pads its scroll content with useTabBarClearance().
 */
export default function TabsLayout() {
  const { colors } = useTheme();
  const onboarded = useSettingsStore((s) => s.onboarded);
  // The visible tab, from the URL (re-renders this layout on every switch). Null while a screen outside
  // the tabs (a sheet) is on top.
  const segments = useSegments() as string[];
  const current = segments[0] === '(tabs)' ? (segments[1] ?? 'index') : null;
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        // Hidden tabs stay mounted underneath; make sure they never take a touch meant for the visible one.
        sceneStyle: {
          backgroundColor: colors.background,
          pointerEvents: current === null || route.name === current ? 'auto' : 'none',
        },
      })}>
      <Tabs.Screen name="index" options={{ title: 'Spin' }} />
      <Tabs.Screen name="spots" options={{ title: 'Spots' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
