import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { weightAfterAccept, weightAfterReject } from '@/domain/history';
import { LEARNED_WEIGHT, type Spot, type SpotInput } from '@/domain/types';
import { migrator } from '@/lib/migrate';
import { persistStorage } from '@/lib/storage';

interface SpotsState {
  spots: Spot[];
  addSpot: (input: SpotInput) => Spot;
  addSpots: (inputs: SpotInput[]) => void;
  updateSpot: (id: string, input: Partial<SpotInput>) => void;
  removeSpot: (id: string) => void;
  toggleFavorite: (id: string) => void;
  /** "Let's go": count the pick and nudge its long-term odds back up. */
  recordPick: (id: string) => void;
  /** Rejected on the result screen: count it and lower its long-term odds a little. */
  recordRejection: (id: string) => void;
  resetLearning: () => void;
  clearAll: () => void;
}

/** Drop empty optional strings so stored spots stay clean. */
function clean(input: Partial<SpotInput>): Partial<SpotInput> {
  const out: Partial<SpotInput> = { ...input };
  for (const key of ['address', 'phone', 'url', 'notes'] as const) {
    const v = out[key]?.trim();
    out[key] = v ? v : undefined;
  }
  if (out.name !== undefined) out.name = out.name.trim();
  return out;
}

function makeSpot(input: SpotInput): Spot {
  const now = new Date().toISOString();
  return {
    ...(clean(input) as SpotInput),
    id: randomUUID(),
    learnedWeight: LEARNED_WEIGHT.initial,
    timesPicked: 0,
    timesRejected: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export const useSpotsStore = create<SpotsState>()(
  persist(
    (set) => ({
      spots: [],
      addSpot: (input) => {
        const spot = makeSpot(input);
        set((s) => ({ spots: [spot, ...s.spots] }));
        return spot;
      },
      addSpots: (inputs) => set((s) => ({ spots: [...inputs.map(makeSpot), ...s.spots] })),
      updateSpot: (id, input) =>
        set((s) => ({
          spots: s.spots.map((sp) =>
            sp.id === id ? { ...sp, ...clean(input), updatedAt: new Date().toISOString() } : sp,
          ),
        })),
      removeSpot: (id) => set((s) => ({ spots: s.spots.filter((sp) => sp.id !== id) })),
      toggleFavorite: (id) =>
        set((s) => ({
          spots: s.spots.map((sp) => (sp.id === id ? { ...sp, favorite: !sp.favorite } : sp)),
        })),
      recordPick: (id) =>
        set((s) => ({
          spots: s.spots.map((sp) =>
            sp.id === id
              ? {
                  ...sp,
                  timesPicked: sp.timesPicked + 1,
                  lastPickedAt: new Date().toISOString(),
                  learnedWeight: weightAfterAccept(sp.learnedWeight),
                }
              : sp,
          ),
        })),
      recordRejection: (id) =>
        set((s) => ({
          spots: s.spots.map((sp) =>
            sp.id === id
              ? { ...sp, timesRejected: sp.timesRejected + 1, learnedWeight: weightAfterReject(sp.learnedWeight) }
              : sp,
          ),
        })),
      resetLearning: () =>
        set((s) => ({ spots: s.spots.map((sp) => ({ ...sp, learnedWeight: LEARNED_WEIGHT.initial })) })),
      clearAll: () => set({ spots: [] }),
    }),
    { name: 'nomwheel.spots', storage: persistStorage, version: 1, migrate: migrator() },
  ),
);

export const useSpot = (id: string | undefined) =>
  useSpotsStore((s) => (id ? s.spots.find((sp) => sp.id === id) : undefined));
