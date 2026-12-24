// What can be bought, and what owning it unlocks (docs/monetization/pricing-plan.html).
// Every purchase is a one-time, non-consumable App Store product with Family Sharing on.
// The originals are free; each pack's six looks are $0.99; All Looks ($2.99) is every theme pack, now and later.
import { PACKS, type PackId } from '@/theme/packs';
import { THEME_GROUPS, type ThemeId } from '@/theme/themes';

/** All Looks. It was called Plus before launch; product ids can't be changed, so the id and this name stay. */
export const PLUS = 'nomwheel.plus';
/** All Looks for someone who owns exactly one pack ($1.99). */
export const COMPLETE_ONE = 'nomwheel.complete.one';
/** All Looks for someone who owns two or more packs ($0.99). */
export const COMPLETE_TWO = 'nomwheel.complete.two';

export const packProductId = (pack: PackId) => `nomwheel.pack.${pack.toLowerCase()}`;

export const ALL_PRODUCT_IDS = [PLUS, ...PACKS.map((p) => packProductId(p.id)), COMPLETE_ONE, COMPLETE_TWO];

/** US prices, shown until the App Store's own (local currency) prices load. */
export const FALLBACK_PRICES: Record<string, string> = {
  [PLUS]: '$2.99',
  [COMPLETE_ONE]: '$1.99',
  [COMPLETE_TWO]: '$0.99',
  ...Object.fromEntries(PACKS.map((p) => [packProductId(p.id), '$0.99'])),
};

export interface Entitlements {
  plus: boolean;
  packs: PackId[];
}

/** Owned product ids → what they unlock. Either "complete the set" product grants All Looks. */
export function entitlementsOf(owned: readonly string[]): Entitlements {
  const has = new Set(owned);
  return {
    plus: has.has(PLUS) || has.has(COMPLETE_ONE) || has.has(COMPLETE_TWO),
    packs: PACKS.filter((p) => has.has(packProductId(p.id))).map((p) => p.id),
  };
}

const PACK_OF = new Map<ThemeId, PackId>(PACKS.flatMap((p) => p.themes.map((t) => [t.id as ThemeId, p.id] as const)));

/** The pack a look belongs to, or undefined for the free originals. */
export const packOfLook = (id: ThemeId): PackId | undefined => PACK_OF.get(id);

export function packUnlocked(pack: PackId, e: Entitlements): boolean {
  return e.plus || e.packs.includes(pack);
}

export function lookUnlocked(id: ThemeId, e: Entitlements): boolean {
  const pack = packOfLook(id);
  return !pack || packUnlocked(pack, e);
}

/**
 * The all-packs offer this person should see: All Looks, or the cheaper "complete the set" once they own
 * packs (Apple has no upgrade pricing, so each is its own product). Null once they have All Looks.
 */
export function allPacksOffer(e: Entitlements): string | null {
  if (e.plus) return null;
  if (e.packs.length === 0) return PLUS;
  return e.packs.length === 1 ? COMPLETE_ONE : COMPLETE_TWO;
}

/** Packs in Settings order. */
export const PACK_IDS: PackId[] = THEME_GROUPS.filter((g) => g.id !== 'originals').map((g) => g.id as PackId);
