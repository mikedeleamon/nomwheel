// Spins started from outside the app (widget links, Siri / Shortcuts), and keeping the widget
// and Siri's preset list in step with the app. iOS only in practice; no-ops elsewhere.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Alert, AppState } from 'react-native';

import * as Shared from '../../modules/nomwheel-shared';
import {
  launchCriteria,
  parseLaunchJson,
  sameCriteria,
  siriPresets,
  widgetPayload,
  widgetPresetOf,
  type LaunchRequest,
} from '@/domain/launch';
import { haptic } from '@/lib/haptics';
import { useHistoryStore } from '@/stores/historyStore';
import { usePresetsStore } from '@/stores/presetsStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useSettingsStore } from '@/stores/settingsStore';

/**
 * Build the requested wheel and spin it as soon as it's ready.
 * Returns false when it can't happen now: the intro isn't done, or a result is waiting to be
 * accepted or rejected (rejections can't be skipped by spinning again from outside).
 */
export function requestLaunch(req: LaunchRequest): boolean {
  const settings = useSettingsStore.getState();
  const session = useSessionStore.getState();
  if (!settings.onboarded || session.result) return false;

  const next = launchCriteria(req, settings.usualSpin, usePresetsStore.getState().presets);
  const same = sameCriteria(next, session.criteria);
  const go = () => {
    if (!same) useSessionStore.getState().setCriteria(next);
    useSessionStore.getState().setAutoSpin(true);
  };
  const n = session.session?.rejections.length ?? 0;
  if (same || !n) {
    go();
  } else {
    // Same rule as changing mode on the Spin tab: never drop tonight's rejections silently.
    haptic.warning();
    Alert.alert('Start a new wheel?', `Tonight’s ${n} ${n === 1 ? 'rejection' : 'rejections'} will be cleared.`, [
      { text: 'Keep this wheel', style: 'cancel' },
      { text: 'New wheel', style: 'destructive', onPress: go },
    ]);
  }
  return true;
}

/** Bring the Spin tab to the front, closing any sheets on top of it. */
export function showSpinTab() {
  try {
    if (router.canDismiss()) router.dismissAll();
    router.navigate('/');
  } catch {
    // Navigation isn't mounted yet (cold start): the app opens on the Spin tab anyway.
  }
}

/** Pick up spins requested by Siri / Shortcuts: at launch, on return to the app, and while running. */
export function useSiriLaunches() {
  useEffect(() => {
    if (!Shared.isAvailable) return;
    const take = (navigate: boolean) => {
      const json = Shared.takeLaunchRequest();
      const req = json ? parseLaunchJson(json, Date.now()) : null;
      if (req && requestLaunch(req) && navigate) showSpinTab();
    };
    take(false);
    const sub = Shared.onLaunchRequest(() => take(true));
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') take(true);
    });
    return () => {
      sub?.remove();
      app.remove();
    };
  }, []);
}

/** Keep the widget (last pick + preset button) and Siri's preset names up to date. */
export function useSharedSync() {
  const last = useHistoryStore((s) => s.entries[0]);
  const presets = usePresetsStore((s) => s.presets);
  const widgetPreset = useSettingsStore((s) => s.widgetPreset);

  useEffect(() => {
    // The native side skips the write (and the widget reload) when nothing changed.
    Shared.setWidgetState(JSON.stringify(widgetPayload(last, widgetPresetOf(presets, widgetPreset))));
  }, [last, presets, widgetPreset]);

  useEffect(() => {
    Shared.setPresets(JSON.stringify(siriPresets(presets)));
  }, [presets]);
}
