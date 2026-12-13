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
 * From the Maps results (one list per `plan.searches` entry), the new places to add: never already
 * saved, not a ruled-out cuisine, within the distance limit, one per name (chains). Takes up to
 * `count`, one search at a time in turn (required ones first), at random within each.
 */
export function chooseNearby(
  found: Spot[][],
  saved: Spot[],
  plan: NearbyPlan,
  here: LatLng,
  rand: () => number = Math.random,
): Spot[] {
  const ok = (p: Spot) => {
    if (saved.some((s) => isSameSpot(p, s))) return false;
    if (p.cuisines.some((c) => plan.exclude.includes(c))) return false;
    const d = spotDistance(here, p);
    return d == null || d <= plan.limit;
  };
  const queues = shuffle(
    found.map((places, i) => ({ required: !!plan.searches[i]?.required, places: shuffle(places.filter(ok), rand) })),
    rand,
  ).sort((a, b) => Number(b.required) - Number(a.required));

  const names = new Set<string>();
  const chosen: Spot[] = [];
  while (chosen.length < plan.count && queues.some((q) => q.places.length)) {
    for (const q of queues) {
      if (chosen.length >= plan.count) break;
      let next = q.places.shift();
      while (next && names.has(next.name.trim().toLowerCase())) next = q.places.shift();
      if (!next) continue;
      names.add(next.name.trim().toLowerCase());
      chosen.push(next);
    }
  }
  return chosen;
}

/** Fisher–Yates, on a copy. */
function shuffle<T>(xs: T[], rand: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
