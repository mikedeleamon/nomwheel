// The home screen icon follows the chosen theme (iOS alternate icons, plugins/withAlternateIcons.js).
// iOS shows an alert on every switch, so the icon changes when the user leaves Settings (not on each
// theme tap while browsing) and, if it's still out of step, at launch.
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';

import * as Shared from '../../modules/nomwheel-shared';
import { getOwnedLook } from '@/stores/purchaseStore';
import { DEFAULT_THEME, type ThemeId } from '@/theme/themes';

/** The icon set for a theme: null = the primary icon (the default theme). Matches withAlternateIcons.js. */
export function iconNameFor(id: ThemeId): string | null {
  return id === DEFAULT_THEME ? null : `AppIcon-${id[0].toUpperCase()}${id.slice(1)}`;
}

let inFlight: Promise<void> | null = null;

/** Switch the icon to the current theme's, if it isn't already. Previews never change the icon. */
export function syncAppIcon(): Promise<void> {
  inFlight ??= (async () => {
    try {
      const want = iconNameFor(getOwnedLook());
      if ((await Shared.getAppIcon()) !== want) await Shared.setAppIcon(want);
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

/** At launch: catch up if a previous switch didn't happen (e.g. the app was closed from Settings). */
export function useAppIconLaunchSync() {
  useEffect(() => {
    void syncAppIcon();
  }, []);
}

/** In Settings: apply the chosen theme's icon when the screen loses focus. */
export function useAppIconOnLeave() {
  useFocusEffect(
    useCallback(
      () => () => {
        void syncAppIcon();
      },
      [],
    ),
  );
}
