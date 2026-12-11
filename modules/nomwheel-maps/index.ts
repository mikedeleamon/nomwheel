// Apple MapKit place search (iOS). On other platforms the native module is missing and every
// call resolves to an empty list; see src/lib/places.ts for the provider seam (Android: PLACES_API_KEY).
import { requireOptionalNativeModule } from 'expo';

export interface MapPlace {
  name: string;
  address?: string;
  latitude: number;
  longitude: number;
  phone?: string;
  url?: string;
  /** Apple Maps place identifier (iOS 18+). */
  id?: string;
  /** MKPointOfInterestCategory raw value, e.g. "MKPOICategoryRestaurant". */
  category?: string;
}

export interface SearchOptions {
  latitude?: number;
  longitude?: number;
  /** Meters. */
  radius?: number;
  limit?: number;
}

interface NomwheelMapsNative {
  search(query: string, options: SearchOptions): Promise<MapPlace[]>;
  nearby(query: string | null, options: SearchOptions): Promise<MapPlace[]>;
}

const native = requireOptionalNativeModule<NomwheelMapsNative>('NomwheelMaps');

export const isAvailable = native != null;

export function search(query: string, options: SearchOptions = {}): Promise<MapPlace[]> {
  return native ? native.search(query, options) : Promise.resolve([]);
}

export function nearby(query: string | null, options: SearchOptions): Promise<MapPlace[]> {
  return native ? native.nearby(query, options) : Promise.resolve([]);
}
