// Place search provider. iOS: Apple MapKit via the local NomwheelMaps module (free, no key).
// Android (later): plug a Google Places / Foursquare provider in here, keyed by PLACES_API_KEY.
import { Platform } from 'react-native';

import * as Maps from '../../modules/nomwheel-maps';
import type { MapPlace } from '../../modules/nomwheel-maps';
import { guessCuisines } from '@/domain/catalog';
import type { LatLng } from '@/domain/geo';
import { LEARNED_WEIGHT, type Spot, type SpotInput } from '@/domain/types';

export type { MapPlace };

/** Placeholder for the Android provider (see PRODUCT_SPEC §5). Not used on iOS. */
export const PLACES_API_KEY = process.env.EXPO_PUBLIC_PLACES_API_KEY ?? '';

export const placesAvailable = Platform.OS === 'ios' && Maps.isAvailable;

/** Where "Add a spot" goes: Maps search when available, else the manual form. */
export const ADD_SPOT_ROUTE = placesAvailable ? ('/spot/search' as const) : ('/spot/new' as const);

export function searchPlaces(query: string, near?: LatLng, radius = 25000): Promise<MapPlace[]> {
  return Maps.search(query, { latitude: near?.lat, longitude: near?.lng, radius, limit: 25 });
}

export function nearbyPlaces(query: string | null, near: LatLng, radius: number, limit = 25): Promise<MapPlace[]> {
  return Maps.nearby(query, { latitude: near.lat, longitude: near.lng, radius, limit });
}

/** A Maps result as a new spot, ready for the spot form. */
export function placeToInput(place: MapPlace): SpotInput {
  const cafe = place.category === 'MKPOICategoryCafe' || place.category === 'MKPOICategoryBakery';
  return {
    name: place.name,
    type: 'place',
    cuisines: guessCuisines(place.name),
    modes: cafe ? ['dineIn', 'takeout'] : ['dineIn', 'takeout', 'delivery'],
    address: place.address,
    phone: place.phone,
    url: place.url,
    lat: place.latitude,
    lng: place.longitude,
    mapItemId: place.id,
    favorite: true,
  };
}

/** Stable id for an unsaved place on tonight's wheel. */
export const nearbyId = (p: MapPlace) => `nearby:${p.id ?? `${p.name}@${p.latitude.toFixed(4)},${p.longitude.toFixed(4)}`}`;
export const isNearbyId = (id: string) => id.startsWith('nearby:');

/** An unsaved place as a temporary spot (✨ on the wheel). Not stored unless the user saves it. */
export function placeToTempSpot(place: MapPlace, extraCuisines: string[] = []): Spot {
  const input = placeToInput(place);
  const now = new Date().toISOString();
  return {
    ...input,
    cuisines: [...new Set([...input.cuisines, ...extraCuisines])],
    favorite: false,
    id: nearbyId(place),
    learnedWeight: LEARNED_WEIGHT.initial,
    timesPicked: 0,
    timesRejected: 0,
    createdAt: now,
    updatedAt: now,
  };
}
