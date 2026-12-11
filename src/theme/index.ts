import { useMemo } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { useSettingsStore } from '@/stores/settingsStore';

// Warm, appetizing palette: tomato primary, saffron accent, creamy neutrals.
// Text pairs meet WCAG AA (4.5:1): primary on background/surface/primarySoft, primaryText on primary.
// The wheel colors are decorative; slice labels pick black or white per slice (Wheel.tsx).
const light = {
  background: '#FFF8F1',
  surface: '#FFFFFF',
  surfaceAlt: '#F6EDE3',
  text: '#2A1A12',
  textMuted: '#7D6A5E',
  border: '#EADCCF',
  primary: '#C4381F',
  primaryText: '#FFFFFF',
  primarySoft: '#FDEAE5',
  accent: '#F4A21B',
  success: '#2E9E5B',
  danger: '#D2372B',
  star: '#F4A21B',
  wheel: ['#E8492F', '#F4A21B', '#2E9E5B', '#3B7DD8', '#9B59B6', '#E86A92', '#14A3A3', '#F07B3F'],
};

export type Colors = typeof light;

const dark: Colors = {
  background: '#17110E',
  surface: '#221A15',
  surfaceAlt: '#2D231D',
  text: '#F8EEE6',
  textMuted: '#B3A194',
  border: '#3A2E26',
  primary: '#FF6A4D',
  // Dark text on coral: white on #FF6A4D is only 2.8:1.
  primaryText: '#1A0F0A',
  primarySoft: '#4A2219',
  accent: '#FFB840',
  success: '#4CC27E',
  danger: '#FF5E50',
  star: '#FFB840',
  wheel: ['#FF6A4D', '#FFB840', '#4CC27E', '#5A9BF0', '#B47AD0', '#F08AAD', '#2EC4C4', '#FF9562'],
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 18, xl: 28, pill: 999 } as const;

export function useTheme() {
  const system = useColorScheme();
  const pref = useSettingsStore((s) => s.theme);
  const scheme: 'light' | 'dark' = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
  return { scheme, colors: scheme === 'dark' ? dark : light };
}

/**
 * Define themed styles once, outside the component:
 *   const useStyles = makeStyles((c) => ({ root: { backgroundColor: c.background } }));
 *   const styles = useStyles();
 */
type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

export function makeStyles<const T extends NamedStyles>(factory: (c: Colors) => T) {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)) as T, [colors]);
  };
}
