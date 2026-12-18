import * as Location from 'expo-location';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { LatLng } from '@/domain/geo';
import { migrator } from '@/lib/migrate';
import { persistStorage } from '@/lib/storage';

export type LocationStatus = 'unknown' | 'undetermined' | 'granted' | 'denied';

interface LocationState {
  status: LocationStatus;
  /** Can the system prompt still be shown? False after "Don't Allow". */
  canAsk: boolean;
  /** Last known position. Kept on device only, so distances show instantly next launch. */
  here?: LatLng;
  updatedAt?: number;
  loading: boolean;
  /** Read the permission without prompting; refresh the position if already allowed. */
  check: () => Promise<void>;
  /** Ask for when-in-use permission if needed, then get the position. Returns it, if any. */
  locate: () => Promise<LatLng | undefined>;
}

const FRESH_MS = 5 * 60 * 1000;
/** iOS can drop a permission prompt (e.g. while another app's alert is up), leaving the request
 *  pending forever. After this long, re-read the status so the user can try again. */
const PROMPT_TIMEOUT_MS = 20000;
const POSITION_TIMEOUT_MS = 15000;

const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T | undefined> =>
  Promise.race([p, new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), ms))]);

async function readPosition(): Promise<LatLng | undefined> {
  const last = await Location.getLastKnownPositionAsync({ maxAge: FRESH_MS, requiredAccuracy: 500 });
  const pos =
    last ??
    (await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), POSITION_TIMEOUT_MS));
  return pos ? { lat: pos.coords.latitude, lng: pos.coords.longitude } : undefined;
}

/** One request at a time: callers during a request share its result. */
let inflight: Promise<LatLng | undefined> | null = null;

export const useLocationStore = create<LocationState>()(
  persist(
    (set, get) => ({
      status: 'unknown',
      canAsk: true,
      loading: false,
      check: async () => {
        try {
          const perm = await Location.getForegroundPermissionsAsync();
          set({ status: perm.status as LocationStatus, canAsk: perm.canAskAgain });
          const { updatedAt } = get();
          if (perm.granted && (!updatedAt || Date.now() - updatedAt > FRESH_MS)) await get().locate();
        } catch {
          // Location services unavailable: leave as is.
        }
      },
      locate: () => {
        if (inflight) return inflight;
        set({ loading: true });
        inflight = (async () => {
          try {
            let perm = await Location.getForegroundPermissionsAsync();
            if (!perm.granted && perm.canAskAgain) {
              perm =
                (await withTimeout(Location.requestForegroundPermissionsAsync(), PROMPT_TIMEOUT_MS)) ??
                (await Location.getForegroundPermissionsAsync());
            }
            set({ status: perm.status as LocationStatus, canAsk: perm.canAskAgain });
            if (!perm.granted) return undefined;
            const here = await readPosition();
            if (here) set({ here, updatedAt: Date.now() });
            return here ?? get().here;
          } catch {
            return get().here;
          } finally {
            inflight = null;
            set({ loading: false });
          }
        })();
        return inflight;
      },
    }),
    {
      name: 'nomwheel.location',
      storage: persistStorage,
      version: 1,
      migrate: migrator(),
      partialize: (s) => ({ here: s.here, updatedAt: s.updatedAt }),
    },
  ),
);

/** Current position if location is allowed and known. */
export const useHere = () => useLocationStore((s) => (s.status === 'denied' ? undefined : s.here));

/** Location is off or not allowed yet, so a distance filter can't rule anything out. */
export function useLocationOff(): boolean {
  const here = useHere();
  const status = useLocationStore((s) => s.status);
  return !here && (status === 'denied' || status === 'undetermined');
}
