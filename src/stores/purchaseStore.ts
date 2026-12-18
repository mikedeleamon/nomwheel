// Purchases and theme previews. StoreKit (modules/nomwheel-store) is the source of truth for what's owned;
// the last answer is kept here so unlocked looks stay unlocked offline and at launch.
import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import * as Store from '../../modules/nomwheel-store';
import { ALL_PRODUCT_IDS, entitlementsOf, FALLBACK_PRICES, lookUnlocked, type Entitlements } from '@/domain/purchases';
import { migrator } from '@/lib/migrate';
import { persistStorage } from '@/lib/storage';
import { useSettingsStore } from '@/stores/settingsStore';
import { DEFAULT_THEME, type ThemeId } from '@/theme/themes';

export type StoreStatus = 'loading' | 'ready' | 'unavailable';

/** Trying on a locked look. Never saved: it ends when the app goes to the background. */
export interface Preview {
  look: ThemeId;
  /** browse: while in Settings. spin: carried to the Spin tab for one spin. */
  mode: 'browse' | 'spin';
  /** The one spin has landed: show the "keep this look?" offer back on the Spin tab. */
  spun: boolean;
  /** The purchase sheet is open over Settings: leaving Settings for it doesn't end a browse preview. */
  hold: boolean;
}

interface PurchaseState {
  /** Owned product ids, as StoreKit last reported them. */
  owned: string[];
  /** Simulated purchases: development builds without a StoreKit configuration only. */
  simulated: string[];
  products: Record<string, Store.StoreProduct>;
  status: StoreStatus;
  /** The product being bought, or "restore". */
  busy: string | null;
  /** Locked looks that have had their free spin. Each look gets one, ever. */
  tried: ThemeId[];
  /** The one-time "Five dinners decided" card has been shown. */
  nudged: boolean;
  preview: Preview | null;
  load: () => Promise<void>;
  buy: (id: string) => Promise<Store.PurchaseOutcome>;
  restore: () => Promise<number>;
  startPreview: (look: ThemeId, mode?: Preview['mode']) => void;
  updatePreview: (patch: Partial<Preview>) => void;
  endPreview: () => void;
  /** A spin is happening in a one-spin preview: that look's free spin is now used up. */
  spendPreviewSpin: () => void;
  set: (patch: Partial<Pick<PurchaseState, 'nudged' | 'simulated'>>) => void;
}

/** Development builds with no products from StoreKit (no .storekit configuration) fake purchases instead. */
const canSimulate = (s: PurchaseState) => __DEV__ && s.status === 'unavailable';

export const usePurchaseStore = create<PurchaseState>()(
  persist(
    (set, get) => ({
      owned: [],
      simulated: [],
      products: {},
      status: 'loading',
      busy: null,
      tried: [],
      nudged: false,
      preview: null,

      load: async () => {
        if (!Store.isAvailable) {
          set({ status: 'unavailable' });
          return;
        }
        try {
          const [products, owned] = await Promise.all([Store.getProducts(ALL_PRODUCT_IDS), Store.ownedProducts()]);
          set({
            products: Object.fromEntries(products.map((p) => [p.id, p])),
            owned,
            status: products.length ? 'ready' : 'unavailable',
          });
        } catch {
          // Offline or the store is down: keep the last known purchases.
          set({ status: get().products[ALL_PRODUCT_IDS[0]] ? 'ready' : 'unavailable' });
        }
      },

      buy: async (id) => {
        if (canSimulate(get())) {
          set((s) => ({ simulated: [...new Set([...s.simulated, id])] }));
          return 'purchased';
        }
        set({ busy: id });
        try {
          const outcome = await Store.purchase(id);
          if (outcome === 'purchased') set({ owned: await Store.ownedProducts() });
          return outcome;
        } finally {
          set({ busy: null });
        }
      },

      restore: async () => {
        if (canSimulate(get())) return get().simulated.length;
        set({ busy: 'restore' });
        try {
          const owned = await Store.restore();
          set({ owned });
          return owned.length;
        } finally {
          set({ busy: null });
        }
      },

      startPreview: (look, mode = 'browse') => set({ preview: { look, mode, spun: false, hold: false } }),
      updatePreview: (patch) => set((s) => (s.preview ? { preview: { ...s.preview, ...patch } } : {})),
      endPreview: () => set({ preview: null }),
      spendPreviewSpin: () =>
        set((s) =>
          s.preview?.mode === 'spin' && !s.tried.includes(s.preview.look) ? { tried: [...s.tried, s.preview.look] } : {},
        ),
      set: (patch) => set(patch),
    }),
    {
      name: 'nomwheel.purchases',
      storage: persistStorage,
      version: 1,
      migrate: migrator(),
      partialize: (s) => ({ owned: s.owned, simulated: s.simulated, tried: s.tried, nudged: s.nudged }),
    },
  ),
);

const ownedOf = (s: PurchaseState) => (__DEV__ && s.simulated.length ? [...s.owned, ...s.simulated] : s.owned);

export function getEntitlements(): Entitlements {
  return entitlementsOf(ownedOf(usePurchaseStore.getState()));
}

export function useEntitlements(): Entitlements {
  const owned = usePurchaseStore((s) => s.owned);
  const simulated = usePurchaseStore((s) => s.simulated);
  return useMemo(() => entitlementsOf(__DEV__ ? [...owned, ...simulated] : owned), [owned, simulated]);
}

/** The chosen look if it's still unlocked (a refund or leaving Family Sharing locks it), else the default. */
export function ownedLook(look: ThemeId, e: Entitlements): ThemeId {
  return lookUnlocked(look, e) ? look : DEFAULT_THEME;
}

/** The look the app is wearing: a preview, or the chosen look if it's unlocked. */
export function useActiveLook(): ThemeId {
  const look = useSettingsStore((s) => s.look);
  const preview = usePurchaseStore((s) => s.preview?.look);
  const e = useEntitlements();
  return preview ?? ownedLook(look, e);
}

/** The chosen look, ignoring previews: for the app icon and the widget. */
export function useOwnedLook(): ThemeId {
  const look = useSettingsStore((s) => s.look);
  return ownedLook(look, useEntitlements());
}

export function getOwnedLook(): ThemeId {
  return ownedLook(useSettingsStore.getState().look, getEntitlements());
}

/** App root: load products and purchases, follow purchases made elsewhere, end previews in the background. */
export function usePurchasesSync() {
  useEffect(() => {
    const { load } = usePurchaseStore.getState();
    void load();
    const changes = Store.onEntitlementsChanged((owned) => usePurchaseStore.setState({ owned }));
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
      else if (state === 'background') usePurchaseStore.getState().endPreview();
    });
    return () => {
      changes?.remove();
      app.remove();
    };
  }, []);
}

/** A product's price in the user's storefront, or the US price until the App Store answers. */
export function useDisplayPrice(id: string | null): string {
  const price = usePurchaseStore((s) => (id ? s.products[id]?.displayPrice : undefined));
  return price ?? (id ? (FALLBACK_PRICES[id] ?? '') : '');
}
