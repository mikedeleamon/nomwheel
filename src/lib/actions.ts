// Result-screen actions (§3.7): directions, call, website, order. Deep links only, no APIs.
import { ActionSheetIOS, Alert, Linking, Platform } from 'react-native';

import { cuisineLabel } from '@/domain/catalog';
import type { Spot } from '@/domain/types';

type Choice = { label: string; url: string };

/** Let the user pick between apps, or open the only one directly. */
function openChoice(title: string, choices: Choice[]) {
  const open = (url: string) =>
    Linking.openURL(url).catch(() => Alert.alert('Couldn’t open that', 'The app or page isn’t available.'));
  if (choices.length === 1) return open(choices[0].url);
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { title, options: [...choices.map((c) => c.label), 'Cancel'], cancelButtonIndex: choices.length },
      (i) => {
        if (i < choices.length) open(choices[i].url);
      },
    );
  } else {
    Alert.alert(title, undefined, [
      ...choices.map((c) => ({ text: c.label, onPress: () => open(c.url) })),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  }
}

const enc = encodeURIComponent;

/** What to search for when a "cuisine" spot (e.g. "Thai") wins: any place serving it. */
const cuisineQuery = (spot: Spot) => (spot.cuisines.length ? `${cuisineLabel(spot.cuisines[0])} food` : spot.name);

export const canDirect = (spot: Spot) =>
  spot.type === 'cuisine' || (spot.type === 'place' && ((spot.lat != null && spot.lng != null) || !!spot.address));

/** Apple Maps, or Google Maps if it's installed. A cuisine spot searches nearby instead. */
export async function openDirections(spot: Spot) {
  const hasGoogle = Platform.OS === 'ios' && (await Linking.canOpenURL('comgooglemaps://').catch(() => false));
  let apple: string;
  let google: string;
  if (spot.type === 'cuisine') {
    const q = enc(cuisineQuery(spot));
    apple = `https://maps.apple.com/?q=${q}`;
    google = `comgooglemaps://?q=${q}`;
  } else if (spot.lat != null && spot.lng != null) {
    const ll = `${spot.lat},${spot.lng}`;
    apple = `https://maps.apple.com/?daddr=${ll}&q=${enc(spot.name)}`;
    google = `comgooglemaps://?daddr=${ll}&q=${enc(spot.name)}`;
  } else {
    const where = enc(`${spot.name}, ${spot.address ?? ''}`);
    apple = `https://maps.apple.com/?daddr=${where}`;
    google = `comgooglemaps://?daddr=${where}`;
  }
  openChoice(spot.type === 'cuisine' ? `Find ${cuisineQuery(spot)}` : `Directions to ${spot.name}`, [
    { label: 'Apple Maps', url: apple },
    ...(hasGoogle ? [{ label: 'Google Maps', url: google }] : []),
  ]);
}

export const canCall = (spot: Spot) => !!spot.phone && /\d/.test(spot.phone);
export function call(spot: Spot) {
  openChoice(`Call ${spot.name}`, [{ label: 'Call', url: `tel:${spot.phone!.replace(/[^\d+]/g, '')}` }]);
}

export const canVisit = (spot: Spot) => !!spot.url?.trim();
export function visit(spot: Spot) {
  const url = spot.url!.trim();
  openChoice(spot.name, [{ label: 'Website', url: /^https?:\/\//i.test(url) ? url : `https://${url}` }]);
}

/** Order works for places and cuisines that deliver or take out (or don't say). */
export const canOrder = (spot: Spot) =>
  spot.type !== 'home' && (!spot.modes.length || spot.modes.some((m) => m === 'delivery' || m === 'takeout'));

/** DoorDash or Uber Eats, searching by name (universal links open the app if installed). */
export function order(spot: Spot) {
  const q = enc(spot.type === 'cuisine' ? cuisineQuery(spot).replace(/ food$/, '') : spot.name);
  openChoice(`Order ${spot.name}`, [
    { label: 'DoorDash', url: `https://www.doordash.com/search/store/${q}/` },
    { label: 'Uber Eats', url: `https://www.ubereats.com/search?q=${q}` },
  ]);
}
