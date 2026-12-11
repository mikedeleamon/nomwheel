// Core domain types. See docs/PRODUCT_SPEC.md §5.

export type SpotType = 'place' | 'cuisine' | 'home';
export type Mode = 'dineIn' | 'takeout' | 'delivery' | 'home';
export type Price = 1 | 2 | 3 | 4;

export interface Spot {
  id: string;
  name: string;
  type: SpotType;
  cuisines: string[];
  price?: Price;
  modes: Mode[];
  address?: string;
  lat?: number;
  lng?: number;
  phone?: string;
  url?: string;
  /** Apple MapKit item identifier, when added via map search (milestone 4). */
  mapItemId?: string;
  notes?: string;
  favorite: boolean;
  /** Long-term odds multiplier, 0.4–1.5. Starts at 1.0 (equal slices). */
  learnedWeight: number;
  timesPicked: number;
  timesRejected: number;
  lastPickedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/** The fields a user edits in the spot form. */
export type SpotInput = Pick<
  Spot,
  'name' | 'type' | 'cuisines' | 'price' | 'modes' | 'address' | 'phone' | 'url' | 'notes' | 'favorite'
> &
  Partial<Pick<Spot, 'lat' | 'lng' | 'mapItemId'>>;

export const LEARNED_WEIGHT = { initial: 1.0, min: 0.4, max: 1.5 } as const;
