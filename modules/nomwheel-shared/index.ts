// App Group bridge for the iOS widget and Siri (modules/nomwheel-shared/ios). Missing on other
// platforms: every call is a no-op and no launch requests arrive.
import { requireOptionalNativeModule, type EventSubscription } from 'expo';

interface NomwheelSharedNative {
  appGroupAvailable: boolean;
  setWidgetState(json: string): void;
  setPresets(json: string): void;
  takeLaunchRequest(): string | null;
  getAppIcon(): Promise<string | null>;
  setAppIcon(name: string | null): Promise<boolean>;
  addListener(event: 'onLaunchRequest', listener: () => void): EventSubscription;
}

const native = requireOptionalNativeModule<NomwheelSharedNative>('NomwheelShared');

export const isAvailable = native != null;
export const appGroupAvailable = native?.appGroupAvailable ?? false;

export function setWidgetState(json: string): void {
  native?.setWidgetState(json);
}

export function setPresets(json: string): void {
  native?.setPresets(json);
}

export function takeLaunchRequest(): string | null {
  return native?.takeLaunchRequest() ?? null;
}

/** Siri / Shortcuts asked for a spin while the app is running. Call takeLaunchRequest() to read it. */
export function onLaunchRequest(listener: () => void): EventSubscription | null {
  return native ? native.addListener('onLaunchRequest', listener) : null;
}

/** The alternate home screen icon in use, or null for the primary one (or off iOS). */
export async function getAppIcon(): Promise<string | null> {
  return native ? native.getAppIcon() : null;
}

/** Switch the home screen icon (null = primary). False when unsupported or it failed. */
export async function setAppIcon(name: string | null): Promise<boolean> {
  return native ? native.setAppIcon(name) : false;
}
