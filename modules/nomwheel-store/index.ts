// StoreKit 2 one-time purchases (modules/nomwheel-store/ios). Missing off iOS: the store is unavailable
// there and nothing can be bought.
import { requireOptionalNativeModule, type EventSubscription } from 'expo';

export interface StoreProduct {
  id: string;
  displayName: string;
  /** Formatted for the user's storefront, e.g. "$2.99" or "2,99 €". */
  displayPrice: string;
  price: number;
  familyShareable: boolean;
}

export type PurchaseOutcome = 'purchased' | 'pending' | 'cancelled';

interface NomwheelStoreNative {
  getProducts(ids: string[]): Promise<StoreProduct[]>;
  purchase(id: string): Promise<PurchaseOutcome>;
  ownedProducts(): Promise<string[]>;
  restore(): Promise<string[]>;
  addListener(event: 'onEntitlementsChanged', listener: (e: { owned: string[] }) => void): EventSubscription;
}

const native = requireOptionalNativeModule<NomwheelStoreNative>('NomwheelStore');

export const isAvailable = native != null;

export async function getProducts(ids: string[]): Promise<StoreProduct[]> {
  return native ? native.getProducts(ids) : [];
}

export async function purchase(id: string): Promise<PurchaseOutcome> {
  if (!native) throw new Error('Purchases aren’t available on this device.');
  return native.purchase(id);
}

export async function ownedProducts(): Promise<string[]> {
  return native ? native.ownedProducts() : [];
}

export async function restore(): Promise<string[]> {
  if (!native) throw new Error('Purchases aren’t available on this device.');
  return native.restore();
}

/** Purchases that finished outside the app's own flow: Ask to Buy, Family Sharing, refunds. */
export function onEntitlementsChanged(listener: (owned: string[]) => void): EventSubscription | null {
  return native ? native.addListener('onEntitlementsChanged', (e) => listener(e.owned)) : null;
}
