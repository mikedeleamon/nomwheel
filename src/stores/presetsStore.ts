import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { BUILT_IN_PRESETS, type Preset } from '@/domain/filters';
import { migrator } from '@/lib/migrate';
import { persistStorage } from '@/lib/storage';

type PresetInput = Pick<Preset, 'name' | 'emoji' | 'answers'>;

interface PresetsState {
  presets: Preset[];
  addPreset: (input: PresetInput) => Preset;
  updatePreset: (id: string, input: PresetInput) => void;
  /** Custom presets only; built-ins can be edited and restored but not deleted. */
  removePreset: (id: string) => void;
  restoreBuiltIn: (id: string) => void;
}

export const usePresetsStore = create<PresetsState>()(
  persist(
    (set) => ({
      presets: BUILT_IN_PRESETS,
      addPreset: (input) => {
        const preset: Preset = { ...input, id: randomUUID(), builtIn: false };
        set((s) => ({ presets: [...s.presets, preset] }));
        return preset;
      },
      updatePreset: (id, input) =>
        set((s) => ({ presets: s.presets.map((p) => (p.id === id ? { ...p, ...input } : p)) })),
      removePreset: (id) => set((s) => ({ presets: s.presets.filter((p) => p.builtIn || p.id !== id) })),
      restoreBuiltIn: (id) => {
        const original = BUILT_IN_PRESETS.find((p) => p.id === id);
        if (original) set((s) => ({ presets: s.presets.map((p) => (p.id === id ? original : p)) }));
      },
    }),
    { name: 'nomwheel.presets', storage: persistStorage, version: 1, migrate: migrator() },
  ),
);

export const usePreset = (id: string | undefined) =>
  usePresetsStore((s) => (id ? s.presets.find((p) => p.id === id) : undefined));
