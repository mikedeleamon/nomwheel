// Distances. Pure functions. See PRODUCT_SPEC §3.2 (How far?) and §3.11 (units).
import type { Distance } from './filters';

export interface LatLng {
  lat: number;
  lng: number;
}

export type Units = 'km' | 'mi';

/** Max distance per "How far?" answer, in meters. */
export const DISTANCE_LIMIT_M: Record<Distance, number> = {
  walk: 1000,
  short: 8000,
  any: Number.POSITIVE_INFINITY,
};

/** How wide to search Maps for nearby places, in meters. */
export const SEARCH_RADIUS_M: Record<Distance, number> = {
  walk: 1200,
  short: 8000,
  any: 25000,
};

const R = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in meters. */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Distance from `here` to a spot, or undefined if either is unknown. */
export function spotDistance(here: LatLng | undefined, spot: { lat?: number; lng?: number }): number | undefined {
  if (!here || spot.lat == null || spot.lng == null) return undefined;
  return distanceMeters(here, { lat: spot.lat, lng: spot.lng });
}

/** "350 m", "2.4 km", "0.2 mi", "12 mi". */
export function formatDistance(meters: number, units: Units): string {
  if (units === 'mi') {
    const mi = meters / 1609.344;
    if (mi < 0.1) return `${Math.max(50, Math.round((meters * 3.28084) / 50) * 50)} ft`;
    return mi < 10 ? `${mi.toFixed(1)} mi` : `${Math.round(mi)} mi`;
  }
  if (meters < 1000) return `${Math.max(50, Math.round(meters / 50) * 50)} m`;
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

/** Labels for the "How far?" answers in the user's units. */
export function distanceLabel(d: Distance, units: Units): string {
  switch (d) {
    case 'walk':
      return units === 'mi' ? 'Walkable (~½ mi)' : 'Walkable (~1 km)';
    case 'short':
      return units === 'mi' ? 'Short drive (~5 mi)' : 'Short drive (~8 km)';
    case 'any':
      return 'Worth the trip';
  }
}

/** Miles for the US, UK, Liberia and Myanmar; kilometers elsewhere. */
export function defaultUnits(locale: string | undefined): Units {
  const region = locale?.split(/[-_]/)[1]?.toUpperCase();
  return region && ['US', 'GB', 'LR', 'MM'].includes(region) ? 'mi' : 'km';
}
