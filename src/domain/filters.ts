// What goes on the wheel: questionnaire answers, presets, She Picks categories, and the
// "loosen a filter" suggestions when too few spots match. Pure functions. See PRODUCT_SPEC §3.2–3.4.

import { cuisineLabel, priceLabel } from './catalog';
import { DISTANCE_LIMIT_M, SEARCH_RADIUS_M, spotDistance, type LatLng } from './geo';
import type { Mode, Price, Spot } from './types';

export type Vibe = 'date' | 'lazy' | 'cheap' | 'celebrate';
export type Distance = 'walk' | 'short' | 'any';
/** favorites/all: saved spots. nearby: only new places from Maps. mix: favorites + a few new places. */
export type Source = 'favorites' | 'all' | 'nearby' | 'mix';

/** Every answer is optional: a skipped question doesn't filter anything. */
export interface QuestionnaireAnswers {
  vibe?: Vibe;
  /** Any of these ways of eating. */
  modes?: Mode[];
  /** Any of these price levels. */
  prices?: Price[];
  /** How far from here. Spots without a location (and home options) are never ruled out. */
  distance?: Distance;
  /** Craving: the spot must have at least one of these cuisines. */
  include?: string[];
  /** Not tonight: the spot must have none of these cuisines. */
  exclude?: string[];
  /** Where slices come from. Defaults to favorites. */
  source?: Source;
}

export interface Preset {
  id: string;
  name: string;
  emoji: string;
  answers: QuestionnaireAnswers;
  builtIn: boolean;
}

/** Category for She Picks: a cuisine key, or HOME_CATEGORY for stay-in options. */
export const HOME_CATEGORY = 'home';

export type SpinCriteria =
  | { kind: 'quick' }
  /** `label` names where loosened filters came from, e.g. "Date night (loosened)". */
  | { kind: 'questionnaire'; answers: QuestionnaireAnswers; label?: string }
  | { kind: 'preset'; presetId: string }
  /** She Picks: any of these. */
  | { kind: 'category'; categories: string[] };

export const VIBES: { key: Vibe; label: string; emoji: string }[] = [
  { key: 'date', label: 'Date night', emoji: '🌙' },
  { key: 'lazy', label: 'Lazy Sunday', emoji: '🛋️' },
  { key: 'cheap', label: 'Cheap & quick', emoji: '💸' },
  { key: 'celebrate', label: 'Celebrate', emoji: '🎉' },
];

/** "How far?" answers. Labels depend on units: see distanceLabel in geo.ts. */
export const DISTANCES: Distance[] = ['walk', 'short', 'any'];

/** Built-in presets (§3.3). Their ids double as the vibe they stand for. */
export const BUILT_IN_PRESETS: Preset[] = [
  {
    id: 'date',
    name: 'Date night',
    emoji: '🌙',
    builtIn: true,
    answers: { vibe: 'date', modes: ['dineIn'], prices: [2, 3], distance: 'short' },
  },
  {
    id: 'lazy',
    name: 'Lazy Sunday',
    emoji: '🛋️',
    builtIn: true,
    answers: { vibe: 'lazy', modes: ['takeout', 'delivery', 'home'], distance: 'short' },
  },
  {
    id: 'cheap',
    name: 'Cheap & quick',
    emoji: '💸',
    builtIn: true,
    answers: { vibe: 'cheap', modes: ['takeout'], prices: [1], distance: 'short' },
  },
  {
    id: 'celebrate',
    name: 'Celebrate',
    emoji: '🎉',
    builtIn: true,
    answers: { vibe: 'celebrate', modes: ['dineIn'], prices: [3, 4], distance: 'any' },
  },
];

const nonEmpty = <T,>(xs: T[] | undefined): xs is T[] => !!xs && xs.length > 0;

/** Ways a spot can be eaten. Blank means unknown, so it isn't ruled out. */
function spotModes(spot: Spot): Mode[] {
  if (spot.modes.length) return spot.modes;
  return spot.type === 'home' ? ['home'] : ['dineIn', 'takeout', 'delivery'];
}

/** Is the spot farther than the "How far?" answer allows? Unknown location never counts as too far. */
function tooFar(spot: Spot, distance: Distance | undefined, here: LatLng | undefined): boolean {
  if (!distance || distance === 'any' || spot.type === 'home') return false;
  const d = spotDistance(here, spot);
  return d != null && d > DISTANCE_LIMIT_M[distance];
}

/** Does a saved spot pass every answered question? Unknown fields (no price, no modes, no location)
 *  never rule a spot out. */
export function matchesAnswers(spot: Spot, a: QuestionnaireAnswers, here?: LatLng): boolean {
  const source = a.source ?? 'favorites';
  if (source === 'nearby') return false;
  if ((source === 'favorites' || source === 'mix') && !spot.favorite) return false;
  if (tooFar(spot, a.distance, here)) return false;
  if (nonEmpty(a.modes) && !spotModes(spot).some((m) => a.modes!.includes(m))) return false;
  if (nonEmpty(a.prices) && spot.price && !a.prices.includes(spot.price)) return false;
  if (nonEmpty(a.include) && !spot.cuisines.some((c) => a.include!.includes(c))) return false;
  if (nonEmpty(a.exclude) && spot.cuisines.some((c) => a.exclude!.includes(c))) return false;
  return true;
}

export function matchesCategory(spot: Spot, category: string): boolean {
  return category === HOME_CATEGORY ? spot.type === 'home' : spot.cuisines.includes(category);
}

/** The answers behind any criteria (quick = favorites only). Category spins don't use answers. */
export function answersFor(criteria: SpinCriteria, presets: Preset[]): QuestionnaireAnswers | null {
  switch (criteria.kind) {
    case 'quick':
      return { source: 'favorites' };
    case 'questionnaire':
      return criteria.answers;
    case 'preset':
      return presets.find((p) => p.id === criteria.presetId)?.answers ?? { source: 'favorites' };
    case 'category':
      return null;
  }
}

/** Saved spots that can go on the wheel for these criteria, in library order. */
export function candidates(spots: Spot[], criteria: SpinCriteria, presets: Preset[], here?: LatLng): Spot[] {
  if (criteria.kind === 'category') {
    return spots.filter((s) => criteria.categories.some((c) => matchesCategory(s, c)));
  }
  const answers = answersFor(criteria, presets)!;
  return spots.filter((s) => matchesAnswers(s, answers, here));
}

/** What to ask Maps for: new places to add to tonight's wheel (§3.2 Q6, §3.4 She Picks + Surprise Me). */
export interface NearbyPlan {
  /** Changes whenever the request does, so the app knows when to search again. */
  key: string;
  /** One Maps search each; new places are taken from them in turn. */
  searches: NearbySearch[];
  /** Meters. */
  radius: number;
  /** Max distance a place may be, in meters (Maps results can spill past the radius). */
  limit: number;
  /** How many new places to add. */
  count: number;
  /** Cuisines ruled out tonight. */
  exclude: string[];
}

export interface NearbySearch {
  /** Free-text search ("Thai"), or null for any restaurant. */
  query: string | null;
  /** Cuisines to tag the places with (Maps doesn't say), so they match the wheel's filter. */
  cuisines: string[];
  /** Served before the others: a picked category with nothing saved. */
  required: boolean;
}

/** Keeps Apple Maps from throttling when many categories are picked. */
const MAX_SEARCHES = 5;

/** Restaurants can be eaten in, taken out or delivered; a home-only filter rules them out. */
const RESTAURANT_MODES: Mode[] = ['dineIn', 'takeout', 'delivery'];

/** How many ✨ places Surprise Me adds: 1 to a small wheel, 2 to a bigger one. */
export const surpriseCount = (wheelSize: number) => (wheelSize >= 4 ? 2 : 1);

/**
 * New nearby places to add for these criteria, or null for none. `saved` is how many saved spots
 * are already on the wheel. Pure: the app runs the search.
 */
export function nearbyPlan(
  criteria: SpinCriteria,
  presets: Preset[],
  /** `savedCuisines`: cuisines the saved spots on the wheel already cover. */
  opts: { surprise: boolean; saved: number; savedCuisines?: string[] },
): NearbyPlan | null {
  const make = (p: Omit<NearbyPlan, 'key' | 'limit' | 'radius'> & { distance?: Distance }): NearbyPlan | null => {
    if (p.count <= 0) return null;
    const distance = p.distance ?? 'short';
    const { distance: _d, ...rest } = p;
    const plan = { ...rest, radius: SEARCH_RADIUS_M[distance], limit: DISTANCE_LIMIT_M[distance] };
    return { ...plan, key: JSON.stringify([plan.searches, plan.radius, plan.count, plan.exclude]) };
  };

  if (criteria.kind === 'category') {
    // She Picks: every picked cuisine gets on the wheel. Fill in a wheel with fewer than 2 saved
    // spots; otherwise search only for cuisines with nothing saved, plus any surprise.
    const picked = criteria.categories.filter((c) => c !== HOME_CATEGORY);
    const missing = picked.filter((c) => !opts.savedCuisines?.includes(c));
    const fill = opts.saved < 2 ? 5 - opts.saved : opts.surprise ? surpriseCount(opts.saved) : 0;
    const wanted = fill ? [...missing, ...picked.filter((c) => !missing.includes(c))] : missing;
    const searches = wanted
      .slice(0, MAX_SEARCHES)
      .map((c) => ({ query: cuisineLabel(c), cuisines: [c], required: missing.includes(c) }));
    const count = searches.length ? Math.max(fill, Math.min(missing.length, MAX_SEARCHES)) : 0;
    return make({ searches, count, exclude: [] });
  }

  const a = answersFor(criteria, presets)!;
  if (nonEmpty(a.modes) && !a.modes.some((m) => RESTAURANT_MODES.includes(m))) return null;
  const source = a.source ?? 'favorites';
  const count =
    source === 'nearby' ? 8 : source === 'mix' ? 3 : opts.surprise ? surpriseCount(opts.saved) : 0;
  const include = a.include ?? [];
  return make({
    // One search per wheel: crave several cuisines and the first one leads.
    searches: [
      { query: include.length ? cuisineLabel(include[0]) : null, cuisines: include.slice(0, 1), required: false },
    ],
    count,
    exclude: a.exclude ?? [],
    distance: a.distance,
  });
}

/** Short label for the criteria, used on the Spin tab and in History. */
export function criteriaLabel(criteria: SpinCriteria, presets: Preset[]): string {
  switch (criteria.kind) {
    case 'quick':
      return 'Quick spin';
    case 'questionnaire':
      return criteria.label ?? 'Questions';
    case 'preset':
      return presets.find((p) => p.id === criteria.presetId)?.name ?? 'Preset';
    case 'category':
      return `She picked ${categoriesLabel(criteria.categories)}`;
  }
}

export function categoryLabel(category: string): string {
  return category === HOME_CATEGORY ? 'staying in' : cuisineLabel(category);
}

/** "Thai", "Thai or Sushi", "Thai, Sushi or Pizza", then just a count. */
export function categoriesLabel(categories: string[]): string {
  if (categories.length > 3) return `${categories.length} categories`;
  const names = categories.map(categoryLabel);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}` : (names[0] ?? '');
}

const MODE_SHORT: Record<Mode, string> = {
  dineIn: 'Dine-in',
  takeout: 'Takeout',
  delivery: 'Delivery',
  home: 'Home',
};

const DISTANCE_SHORT: Record<Distance, string> = { walk: 'Walkable', short: 'Short drive', any: 'Any distance' };

/**
 * One-line summary of the active filters, e.g. "Dine-in · $$–$$$ · Craving Thai". With `locationOff`,
 * a distance answer reads "Location off", because without a position it rules nothing out.
 */
export function answersSummary(a: QuestionnaireAnswers, opts?: { locationOff?: boolean }): string {
  const parts: string[] = [];
  if (nonEmpty(a.modes)) parts.push(a.modes.map((m) => MODE_SHORT[m]).join('/'));
  if (nonEmpty(a.prices)) {
    const sorted = [...a.prices].sort();
    const contiguous = sorted.every((p, i) => i === 0 || p === sorted[i - 1] + 1);
    parts.push(
      contiguous && sorted.length > 1
        ? `${priceLabel(sorted[0])}–${priceLabel(sorted[sorted.length - 1])}`
        : sorted.map(priceLabel).join(', '),
    );
  }
  if (nonEmpty(a.include)) parts.push(`Craving ${a.include.map(cuisineLabel).join(', ')}`);
  if (nonEmpty(a.exclude)) parts.push(`No ${a.exclude.map(cuisineLabel).join(', ')}`);
  if (a.distance && a.distance !== 'any') parts.push(opts?.locationOff ? 'Location off' : DISTANCE_SHORT[a.distance]);
  if (a.source === 'all') parts.push('All saved spots');
  if (a.source === 'nearby') parts.push('New places nearby');
  if (a.source === 'mix') parts.push('Favorites + new places');
  return parts.join(' · ') || 'No filters';
}

export interface Loosening {
  key: string;
  label: string;
  answers: QuestionnaireAnswers;
  /** How many spots match after loosening. */
  count: number;
}

/**
 * When too few spots match: each filter that could be dropped, and how many spots would match
 * without it. Only suggestions that actually add spots are returned, biggest gain first.
 */
export function loosenings(spots: Spot[], a: QuestionnaireAnswers, here?: LatLng): Loosening[] {
  const current = spots.filter((s) => matchesAnswers(s, a, here)).length;
  const options: Omit<Loosening, 'count'>[] = [];
  if (a.distance && a.distance !== 'any')
    options.push({ key: 'distance', label: 'Any distance', answers: { ...a, distance: 'any' } });
  if (nonEmpty(a.prices)) options.push({ key: 'prices', label: 'Any budget', answers: { ...a, prices: undefined } });
  if (nonEmpty(a.modes))
    options.push({ key: 'modes', label: 'Any way of eating', answers: { ...a, modes: undefined } });
  if (nonEmpty(a.include))
    options.push({ key: 'include', label: 'Drop the craving', answers: { ...a, include: undefined } });
  if (nonEmpty(a.exclude))
    options.push({ key: 'exclude', label: 'Allow ruled-out cuisines', answers: { ...a, exclude: undefined } });
  if ((a.source ?? 'favorites') !== 'all')
    options.push({ key: 'source', label: 'Use all saved spots', answers: { ...a, source: 'all' } });
  return options
    .map((o) => ({ ...o, count: spots.filter((s) => matchesAnswers(s, o.answers, here)).length }))
    .filter((o) => o.count > current)
    .sort((x, y) => y.count - x.count);
}

/** She Picks categories that have at least one saved spot, most spots first. */
export function categoriesWithCounts(spots: Spot[]): { category: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const s of spots) {
    for (const c of new Set(s.cuisines)) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  const home = spots.filter((s) => s.type === 'home').length;
  const list = [...counts].map(([category, count]) => ({ category, count }));
  list.sort((a, b) => b.count - a.count || cuisineLabel(a.category).localeCompare(cuisineLabel(b.category)));
  if (home) list.push({ category: HOME_CATEGORY, count: home });
  return list;
}
