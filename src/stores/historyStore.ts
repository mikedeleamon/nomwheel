import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { HistoryEntry } from '@/domain/history';
import { migrator } from '@/lib/migrate';
import { persistStorage } from '@/lib/storage';

interface HistoryState {
  /** Newest first. */
  entries: HistoryEntry[];
  add: (entry: Omit<HistoryEntry, 'id' | 'at'>) => HistoryEntry;
  remove: (id: string) => void;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      entries: [],
      add: (input) => {
        const entry: HistoryEntry = { ...input, id: randomUUID(), at: new Date().toISOString() };
        set((s) => ({ entries: [entry, ...s.entries] }));
        return entry;
      },
      remove: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
      clear: () => set({ entries: [] }),
    }),
    { name: 'nomwheel.history', storage: persistStorage, version: 1, migrate: migrator() },
  ),
);

export const useHistoryEntry = (id: string | undefined) =>
  useHistoryStore((s) => (id ? s.entries.find((e) => e.id === id) : undefined));
