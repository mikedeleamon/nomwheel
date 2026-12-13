import type { Mode, Price, SpotInput, SpotType } from './types';

export interface Cuisine {
  key: string;
  label: string;
  emoji: string;
}

export const CUISINES: Cuisine[] = [
  { key: 'american', label: 'American', emoji: '🍔' },
  { key: 'bbq', label: 'BBQ', emoji: '🍖' },
  { key: 'breakfast', label: 'Breakfast', emoji: '🥞' },
  { key: 'burgers', label: 'Burgers', emoji: '🍔' },
  { key: 'caribbean', label: 'Caribbean', emoji: '🌴' },
  { key: 'chicken', label: 'Chicken', emoji: '🍗' },
  { key: 'chinese', label: 'Chinese', emoji: '🥡' },
  { key: 'dessert', label: 'Dessert', emoji: '🍰' },
  { key: 'ethiopian', label: 'Ethiopian', emoji: '🫓' },
  { key: 'french', label: 'French', emoji: '🥐' },
  { key: 'greek', label: 'Greek', emoji: '🥙' },
  { key: 'indian', label: 'Indian', emoji: '🍛' },
  { key: 'italian', label: 'Italian', emoji: '🍝' },
  { key: 'japanese', label: 'Japanese', emoji: '🍱' },
  { key: 'korean', label: 'Korean', emoji: '🥘' },
  { key: 'mediterranean', label: 'Mediterranean', emoji: '🫒' },
  { key: 'mexican', label: 'Mexican', emoji: '🌮' },
  { key: 'nigerian', label: 'Nigerian', emoji: '🍲' },
  { key: 'pizza', label: 'Pizza', emoji: '🍕' },
  { key: 'ramen', label: 'Ramen', emoji: '🍜' },
  { key: 'salad', label: 'Salads', emoji: '🥗' },
  { key: 'seafood', label: 'Seafood', emoji: '🦐' },
  { key: 'soul', label: 'Soul food', emoji: '🍽️' },
  { key: 'steak', label: 'Steakhouse', emoji: '🥩' },
  { key: 'sushi', label: 'Sushi', emoji: '🍣' },
  { key: 'thai', label: 'Thai', emoji: '🍤' },
  { key: 'vietnamese', label: 'Vietnamese', emoji: '🍜' },
  { key: 'wings', label: 'Wings', emoji: '🍗' },
];

const CUISINE_BY_KEY = new Map(CUISINES.map((c) => [c.key, c]));

/** Extra words that hint at a cuisine in a place name (the label itself always counts). */
const CUISINE_HINTS: Record<string, string[]> = {
  american: ['diner', 'grill'],
  bbq: ['barbecue', 'bar-b-q', 'smokehouse'],
  breakfast: ['pancake', 'waffle', 'brunch'],
  burgers: ['burger'],
  caribbean: ['jamaican', 'jerk', 'trinidad', 'haitian'],
  chicken: ['fried chicken', 'rotisserie'],
  chinese: ['dim sum', 'dumpling', 'szechuan', 'sichuan', 'cantonese', 'wok'],
  dessert: ['ice cream', 'gelato', 'bakery', 'donut', 'doughnut', 'cake'],
  french: ['bistro', 'brasserie', 'crepe'],
  greek: ['gyro', 'souvlaki'],
  indian: ['curry', 'tandoor', 'masala', 'biryani'],
  italian: ['trattoria', 'osteria', 'pasta', 'ristorante'],
  japanese: ['izakaya', 'yakitori', 'udon', 'tempura'],
  korean: ['bibimbap', 'kbbq'],
  mediterranean: ['falafel', 'shawarma', 'kebab', 'lebanese', 'turkish'],
  mexican: ['taco', 'taqueria', 'burrito', 'cantina'],
  nigerian: ['naija', 'suya', 'jollof'],
  pizza: ['pizzeria'],
  ramen: [],
  salad: ['salads', 'bowl'],
  seafood: ['fish', 'oyster', 'crab', 'lobster', 'poke'],
  soul: ['southern'],
  steak: ['steakhouse', 'chophouse'],
  sushi: ['omakase'],
  thai: [],
  vietnamese: ['pho', 'banh mi'],
  wings: ['wing'],
};

/** Best guess at cuisines from a place's name (Maps results don't say). */
export function guessCuisines(name: string): string[] {
  const n = ` ${name.toLowerCase()} `;
  const hit = (word: string) => new RegExp(`[^a-z]${word.replace(/[-]/g, '\\-')}s?[^a-z]`).test(n);
  return CUISINES.filter((c) => hit(c.label.toLowerCase()) || (CUISINE_HINTS[c.key] ?? []).some(hit))
    .map((c) => c.key)
    .slice(0, 3);
}

export function cuisineLabel(key: string): string {
  return CUISINE_BY_KEY.get(key)?.label ?? key;
}

export const SPOT_TYPES: { key: SpotType; label: string; emoji: string; hint: string }[] = [
  { key: 'place', label: 'Place', emoji: '📍', hint: 'A specific restaurant' },
  { key: 'cuisine', label: 'Cuisine', emoji: '🍜', hint: 'Any spot serving it' },
  { key: 'home', label: 'Home', emoji: '🏠', hint: 'Cook or eat in' },
];

export const MODES: { key: Mode; label: string }[] = [
  { key: 'dineIn', label: 'Dine-in' },
  { key: 'takeout', label: 'Takeout' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'home', label: 'At home' },
];

export const PRICES: Price[] = [1, 2, 3, 4];
export const priceLabel = (p: Price) => '$'.repeat(p);

/** Emoji shown for a spot: home icon, else its first cuisine, else a pin. */
export function spotEmoji(spot: { type: SpotType; cuisines: string[] }): string {
  if (spot.type === 'home') return '🏠';
  const first = spot.cuisines[0];
  return (first && CUISINE_BY_KEY.get(first)?.emoji) || (spot.type === 'cuisine' ? '🍽️' : '📍');
}

/** One-tap starter home options offered on an empty library. */
export const STARTER_HOME_SPOTS: SpotInput[] = [
  { name: 'Leftovers', type: 'home', cuisines: [], modes: ['home'], favorite: true },
  { name: 'Cook pasta night', type: 'home', cuisines: ['italian'], modes: ['home'], favorite: true },
  { name: 'Breakfast for dinner', type: 'home', cuisines: ['breakfast'], modes: ['home'], favorite: true },
  { name: 'Frozen pizza', type: 'home', cuisines: ['pizza'], modes: ['home'], favorite: true },
];

/** The starter options not saved yet (by name), so adding them again never makes duplicates. */
export function missingStarterSpots(spots: { name: string }[]): SpotInput[] {
  const names = new Set(spots.map((s) => s.name.trim().toLowerCase()));
  return STARTER_HOME_SPOTS.filter((s) => !names.has(s.name.toLowerCase()));
}
