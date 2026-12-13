import { useEffect } from 'react';

import type { NearbyPlan } from '@/domain/filters';
import { chooseNearby } from '@/domain/nearby';
import { nearbyPlaces, placesAvailable, placeToTempSpot } from '@/lib/places';
import { useLocationStore } from '@/stores/locationStore';
import { useSessionStore, type NearbyStatus } from '@/stores/sessionStore';
import { useSpotsStore } from '@/stores/spotsStore';
import type { Spot } from '@/domain/types';

const PROMPT_DELAY_MS = 700;
/** Coffee shops and bakeries aren't dinner, unless that's what was searched for. */
const NOT_A_MEAL = ['MKPOICategoryCafe', 'MKPOICategoryBakery'];

/** Apply a finished search only if the wheel still wants it. */
function finish(key: string, extras: Spot[], status: NearbyStatus) {
  const s = useSessionStore.getState();
  if (s.extrasKey === key) s.setExtras(key, extras, status);
}

/**
 * Keep tonight's ✨ places in step with the plan: search Maps when the plan changes, clear them
 * when there's no plan. Asks for location the first time it's needed. To search again (after
 * location is turned on), clear `extrasKey` with retryNearby().
 */
export function useNearbyExtras(plan: NearbyPlan | null) {
  const key = plan?.key ?? null;
  const extrasKey = useSessionStore((s) => s.extrasKey);
  const nearbyStatus = useSessionStore((s) => s.nearbyStatus);
  const locationStatus = useLocationStore((s) => s.status);

  // Location turned on (e.g. back from iOS Settings): search again.
  useEffect(() => {
    if (locationStatus === 'granted' && nearbyStatus === 'noLocation') retryNearby();
  }, [locationStatus, nearbyStatus]);

  useEffect(() => {
    const session = useSessionStore.getState();
    if (!plan || !placesAvailable) {
      if (session.extrasKey !== null || session.extras.length) session.setExtras(null, [], 'idle');
      return;
    }
    if (extrasKey === plan.key) return;

    session.setExtras(plan.key, [], 'loading');
    (async () => {
      // A permission alert during a sheet's closing animation (She Picks, Questions) can break the
      // navigation. If iOS may still ask, let the animation finish first.
      if (useLocationStore.getState().status !== 'granted') await new Promise((r) => setTimeout(r, PROMPT_DELAY_MS));
      const here = await useLocationStore.getState().locate();
      if (!here) return finish(plan.key, [], 'noLocation');
      try {
        const results = await Promise.allSettled(
          plan.searches.map(async ({ query, cuisines }) => {
            const found = await nearbyPlaces(query, here, plan.radius, 25);
            const meals = query ? found : found.filter((p) => !NOT_A_MEAL.includes(p.category ?? ''));
            return meals.map((p) => placeToTempSpot(p, cuisines));
          }),
        );
        // One failed search shouldn't lose the others; only all failing is an error.
        if (results.every((r) => r.status === 'rejected')) return finish(plan.key, [], 'error');
        const temp = results.map((r) => (r.status === 'fulfilled' ? r.value : []));
        finish(plan.key, chooseNearby(temp, useSpotsStore.getState().spots, plan, here), 'ready');
      } catch {
        finish(plan.key, [], 'error');
      }
    })();
    // The key captures everything about the plan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, extrasKey]);
}

export const retryNearby = () => useSessionStore.getState().setExtras(null, [], 'idle');
