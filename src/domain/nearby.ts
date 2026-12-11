// Choosing which nearby Maps places join tonight's wheel. Pure functions. See PRODUCT_SPEC §3.4.
import type { NearbyPlan } from './filters';
import { spotDistance, type LatLng } from './geo';
import type { Spot } from './types';

/** Same place as a saved spot: same Apple Maps id, or same name within ~150 m. */
export function isSameSpot(place: Spot, saved: Spot): boolean {
  if (place.mapItemId && saved.mapItemId === place.mapItemId) return true;
  if (place.name.trim().toLowerCase() !== saved.name.trim().toLowerCase()) return false;
  const d = place.lat != null && place.lng != null ? spotDistance({ lat: place.lat, lng: place.lng }, saved) : undefined;
  return d == null || d < 150;
}

/**
 * From a Maps search, the new places to add: never already saved, not a ruled-out cuisine, within
 * the distance limit, one per name (chains), then a random `count` of them.
 */
export function chooseNearby(
  found: Spot[],
  saved: Spot[],
  plan: NearbyPlan,
  here: LatLng,
  rand: () => number = Math.random,
): Spot[] {
  const names = new Set<string>();
  const ok = found.filter((p) => {
    const name = p.name.trim().toLowerCase();
    if (names.has(name)) return false;
    names.add(name);
    if (saved.some((s) => isSameSpot(p, s))) return false;
    if (p.cuisines.some((c) => plan.exclude.includes(c))) return false;
    const d = spotDistance(here, p);
    return d == null || d <= plan.limit;
  });
  // Fisher–Yates, then take the first `count`.
  for (let i = ok.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ok[i], ok[j]] = [ok[j], ok[i]];
  }
  return ok.slice(0, plan.count);
}
