import * as Haptics from 'expo-haptics';

import { useSettingsStore } from '@/stores/settingsStore';

const enabled = () => useSettingsStore.getState().haptics;

/** Haptics that respect the user's setting. Failures (e.g. simulator) are ignored. */
export const haptic = {
  select: () => {
    if (enabled()) Haptics.selectionAsync().catch(() => {});
  },
  /** A wheel tick: a firm tap while the wheel races, a faint one as it slows (strength 0–1). */
  tick: (strength: number) => {
    if (!enabled()) return;
    const run = strength > 0.5 ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) : Haptics.selectionAsync();
    run.catch(() => {});
  },
  light: () => {
    if (enabled()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  heavy: () => {
    if (enabled()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  },
  success: () => {
    if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  warning: () => {
    if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  },
};
