import Ionicons from '@/components/Icon';
import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import type { IconName } from '@/components/ui';
import { useSettingsStore } from '@/stores/settingsStore';
import { useTheme } from '@/theme';

const icon =
  (name: IconName, active: IconName) =>
  function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? active : name} color={color as string} size={size} />;
  };

export default function TabsLayout() {
  const { colors } = useTheme();
  const onboarded = useSettingsStore((s) => s.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Spin', tabBarIcon: icon('aperture-outline', 'aperture') }} />
      <Tabs.Screen name="spots" options={{ title: 'Spots', tabBarIcon: icon('restaurant-outline', 'restaurant') }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: icon('time-outline', 'time') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('settings-outline', 'settings') }} />
    </Tabs>
  );
}
