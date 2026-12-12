import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';

import { useSettingsStore } from '@/stores/settingsStore';
import { useTheme } from '@/theme';

/**
 * Native tab bar (UITabBarController). On iOS 26+ it's the floating Liquid Glass bar that shrinks
 * while you scroll down; on earlier iOS it's the standard bar. Icons are SF Symbols.
 */
export default function TabsLayout() {
  const { colors } = useTheme();
  const onboarded = useSettingsStore((s) => s.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <NativeTabs tintColor={colors.primaryInk} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Spin</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'arrow.clockwise.circle', selected: 'arrow.clockwise.circle.fill' }} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="spots">
        <NativeTabs.Trigger.Label>Spots</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="fork.knife" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'clock', selected: 'clock.fill' }} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
