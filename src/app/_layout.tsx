import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { headerBack } from '@/components/HeaderBack';
import { HeaderTitle } from '@/components/HeaderTitle';
import { useAppIconLaunchSync } from '@/lib/appIcon';
import { useOrientationPolicy } from '@/lib/layout';
import { useSharedSync, useSiriLaunches } from '@/lib/launch';
import { useLocationStore } from '@/stores/locationStore';
import { usePurchasesSync } from '@/stores/purchaseStore';
import { useTheme } from '@/theme';

export default function RootLayout() {
  const { scheme, colors } = useTheme();
  useSiriLaunches();
  useSharedSync();
  useAppIconLaunchSync();
  usePurchasesSync();
  useOrientationPolicy();

  // Refresh the position on launch and on return to the app, if location is already allowed.
  // Never prompts: the prompt comes the first time a feature needs it.
  useEffect(() => {
    useLocationStore.getState().check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') useLocationStore.getState().check();
    });
    return () => sub.remove();
  }, []);

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primaryInk,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {/* react-native-screens owns the status bar on iOS, and its default ("auto") follows the
          phone's appearance, not the in-app theme picker. Set it from the app theme explicitly. */}
      <Stack
        screenOptions={{
          headerTintColor: colors.primaryInk,
          headerTitle: ({ children }) => <HeaderTitle>{children}</HeaderTitle>,
          contentStyle: { backgroundColor: colors.background },
          statusBarStyle: scheme === 'dark' ? 'light' : 'dark',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="spot/search" options={{ presentation: 'modal', title: 'Add a spot' }} />
        <Stack.Screen name="spot/new" options={{ presentation: 'modal', title: 'New spot' }} />
        <Stack.Screen name="spot/[id]" options={{ presentation: 'modal', title: 'Edit spot' }} />
        {/* No swipe-to-dismiss: a result must be accepted or rejected, or rejections could be skipped. */}
        <Stack.Screen name="result" options={{ presentation: 'modal', headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="questionnaire" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="category" options={{ presentation: 'modal', title: 'She picks' }} />
        <Stack.Screen name="presets" options={{ title: 'Presets', ...headerBack('Back') }} />
        <Stack.Screen name="looks" options={{ title: 'Looks', ...headerBack('Settings') }} />
        <Stack.Screen name="preset/[id]" options={{ presentation: 'modal', title: 'Preset' }} />
        <Stack.Screen name="history/[id]" options={{ presentation: 'modal', title: 'Pick' }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="siri" options={{ presentation: 'modal', title: 'Siri & widget' }} />
        <Stack.Screen name="plus" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>
    </ThemeProvider>
  );
}
