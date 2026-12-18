import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { defaultUnits, type Units } from '@/domain/geo';
import type { UsualSpin } from '@/domain/launch';
import { migrator } from '@/lib/migrate';
import { persistStorage } from '@/lib/storage';
import { DEFAULT_THEME, type ThemeId } from '@/theme/themes';

export type ThemePreference = 'system' | 'light' | 'dark';
export type SpinLength = 'normal' | 'dramatic';

interface SettingsState {
  /** Appearance: light, dark, or follow the phone. */
  theme: ThemePreference;
  /** Which look (Settings › Theme). */
  look: ThemeId;
  sound: boolean;
  haptics: boolean;
  spinLength: SpinLength;
  units: Units;
  /** Surprise Me: add 1–2 nearby places you haven't saved to the wheel. */
  surprise: boolean;
  /** What the widget's Spin button and "Hey Siri, spin Nomwheel" do: Quick, or a preset id. */
  usualSpin: UsualSpin;
  /** The preset on the medium widget's second button. */
  widgetPreset: string;
  /** Finished (or skipped) the first-run intro. */
  onboarded: boolean;
  set: (patch: Partial<Omit<SettingsState, 'set'>>) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      look: DEFAULT_THEME,
      sound: true,
      haptics: true,
      spinLength: 'dramatic',
      units: defaultUnits(Intl.DateTimeFormat().resolvedOptions().locale),
      surprise: false,
      usualSpin: 'quick',
      widgetPreset: 'date',
      onboarded: false,
      set: (patch) => set(patch),
    }),
    { name: 'nomwheel.settings', storage: persistStorage, version: 1, migrate: migrator() },
  ),
);
