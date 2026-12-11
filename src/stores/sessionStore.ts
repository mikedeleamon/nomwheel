import { create } from 'zustand';

import { criteriaLabel, type SpinCriteria } from '@/domain/filters';
import type { Spot, SpotInput } from '@/domain/types';
import { rejectSlice, syncSession, type WeightOf, type WheelSession } from '@/domain/wheel';
import { isNearbyId } from '@/lib/places';
import { useHistoryStore } from '@/stores/historyStore';
import { usePresetsStore } from '@/stores/presetsStore';
import { useSpotsStore } from '@/stores/spotsStore';

/** The winner waiting on the result screen. */
export interface PendingResult {
  spotId: string;
  /** Came from the Final Spin: can only be accepted. */
  final: boolean;
  /** The wheel had one slice, so it was picked without spinning. */
  only: boolean;
}

export type NearbyStatus = 'idle' | 'loading' | 'ready' | 'noLocation' | 'error';

interface SessionState {
  /** How tonight's wheel is built: Quick, Questions, a preset, or She Picks. */
  criteria: SpinCriteria;
  /** Hand-picked off the wheel for tonight. */
  excluded: string[];
  /** Tonight's wheel. Not persisted: a fresh session starts each time the app launches. */
  session: WheelSession | null;
  result: PendingResult | null;
  /** New places from Maps on tonight's wheel (✨). Not saved unless the user saves one. */
  extras: Spot[];
  /** Which nearby search `extras` came from (NearbyPlan.key). */
  extrasKey: string | null;
  nearbyStatus: NearbyStatus;
  /** Spots saved from ✨ places tonight. They don't count toward how many new places to fetch. */
  savedTonight: string[];
  /** Spin as soon as the wheel is ready: set by the widget and Siri. */
  autoSpin: boolean;
  setAutoSpin: (on: boolean) => void;
  setExtras: (key: string | null, extras: Spot[], status: NearbyStatus) => void;
  /** Save a ✨ place to the library. Its slice keeps tonight's state under the new id. */
  saveExtra: (id: string) => Spot | undefined;
  /** Build a new wheel from these criteria. Drops tonight's rejections and hand-picks. */
  setCriteria: (criteria: SpinCriteria) => void;
  /** Hand-pick: switch a slice off or back on. */
  toggleExcluded: (spotId: string) => void;
  /** Match the wheel to the current spot list, keeping tonight's shrinks. */
  sync: (spotIds: string[], weightOf: WeightOf) => void;
  setResult: (result: PendingResult) => void;
  /** Reject the pending result: its slice shrinks tonight and its long-term odds drop a little. */
  reject: () => void;
  /** Accept the pending result: log it to History, update stats, end the session. */
  accept: () => void;
  /** Start over with equal slices, same criteria. */
  reset: () => void;
}

const sameIds = (s: WheelSession | null, ids: string[]) =>
  !!s && s.slices.length === ids.length && s.slices.every((sl, i) => sl.spotId === ids[i]);

export const useSessionStore = create<SessionState>()((set, get) => ({
  criteria: { kind: 'quick' },
  excluded: [],
  session: null,
  result: null,
  extras: [],
  extrasKey: null,
  nearbyStatus: 'idle',
  savedTonight: [],
  autoSpin: false,
  setAutoSpin: (autoSpin) => set({ autoSpin }),
  setCriteria: (criteria) =>
    set({
      criteria,
      excluded: [],
      session: null,
      result: null,
      extras: [],
      extrasKey: null,
      nearbyStatus: 'idle',
      savedTonight: [],
    }),
  setExtras: (extrasKey, extras, nearbyStatus) => set({ extrasKey, extras, nearbyStatus }),
  saveExtra: (id) => {
    const { extras, session, result, excluded, savedTonight } = get();
    const extra = extras.find((e) => e.id === id);
    if (!extra) return undefined;
    const input: SpotInput = {
      name: extra.name,
      type: extra.type,
      cuisines: extra.cuisines,
      modes: extra.modes,
      address: extra.address,
      phone: extra.phone,
      url: extra.url,
      lat: extra.lat,
      lng: extra.lng,
      mapItemId: extra.mapItemId,
      favorite: true,
    };
    const saved = useSpotsStore.getState().addSpot(input);
    const swap = (x: string) => (x === id ? saved.id : x);
    set({
      extras: extras.filter((e) => e.id !== id),
      savedTonight: [...savedTonight, saved.id],
      excluded: excluded.map(swap),
      result: result ? { ...result, spotId: swap(result.spotId) } : result,
      session: session
        ? {
            ...session,
            slices: session.slices.map((sl) => ({ ...sl, spotId: swap(sl.spotId) })),
            rejections: session.rejections.map(swap),
          }
        : session,
    });
    return saved;
  },
  toggleExcluded: (spotId) =>
    set((s) => ({
      excluded: s.excluded.includes(spotId) ? s.excluded.filter((id) => id !== spotId) : [...s.excluded, spotId],
    })),
  sync: (spotIds, weightOf) => {
    const { session } = get();
    if (!sameIds(session, spotIds)) set({ session: syncSession(session, spotIds, weightOf) });
  },
  setResult: (result) => set({ result }),
  reject: () => {
    const { session, result } = get();
    if (!session || !result || result.final || result.only) return;
    if (!isNearbyId(result.spotId)) useSpotsStore.getState().recordRejection(result.spotId);
    set({ session: rejectSlice(session, result.spotId), result: null });
  },
  accept: () => {
    const { session, result, criteria, extras } = get();
    if (result) {
      const spots = useSpotsStore.getState();
      const all = [...spots.spots, ...extras];
      const spot = all.find((s) => s.id === result.spotId);
      if (spot) {
        const nameOf = (id: string) => all.find((s) => s.id === id)?.name ?? 'Deleted spot';
        useHistoryStore.getState().add({
          spotId: spot.id,
          spotName: spot.name,
          spotType: spot.type,
          cuisines: spot.cuisines,
          modeLabel: criteriaLabel(criteria, usePresetsStore.getState().presets),
          rejected: (session?.rejections ?? []).map(nameOf),
          final: result.final && !result.only,
          only: result.only,
        });
        if (!isNearbyId(spot.id)) spots.recordPick(spot.id);
      }
    }
    // Decision made: the next visit to the Spin tab starts a fresh Quick Spin.
    set({
      criteria: { kind: 'quick' },
      excluded: [],
      session: null,
      result: null,
      extras: [],
      extrasKey: null,
      nearbyStatus: 'idle',
      savedTonight: [],
      autoSpin: false,
    });
  },
  reset: () => set({ session: null, result: null }),
}));

/** A spot on tonight's wheel: saved, or a ✨ place from Maps. */
export function useWheelSpot(id: string | undefined): Spot | undefined {
  const saved = useSpotsStore((s) => (id ? s.spots.find((sp) => sp.id === id) : undefined));
  const extra = useSessionStore((s) => (id ? s.extras.find((sp) => sp.id === id) : undefined));
  return saved ?? extra;
}
