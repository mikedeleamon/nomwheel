// Spins requested from outside the app: the widget (nomwheel://spin links) and Siri / Shortcuts.
// Also the data the widget shows. Pure, so it can be tested without React Native.
import { spotEmoji } from './catalog';
import type { Preset, SpinCriteria } from './filters';
import type { HistoryEntry } from './history';

/** "Quick" or a preset id: what a plain "Spin" from the widget or Siri does. */
export type UsualSpin = 'quick' | string;

export interface LaunchRequest {
  /** Spin this preset. Missing: the usual spin. */
  presetId?: string;
}

/** Siri requests older than this were never picked up (e.g. the app was killed); ignore them. */
export const LAUNCH_REQUEST_MAX_AGE_MS = 2 * 60 * 1000;

/**
 * Parse a link into a launch request: `nomwheel://spin`, `nomwheel://spin?preset=date`,
 * or the router's path form `/spin?preset=date`. Anything else returns null.
 */
export function parseLaunchUrl(url: string): LaunchRequest | null {
  const m = /^(?:[a-z][a-z0-9+.-]*:\/\/\/?|\/)?spin\/?(?:\?(.*))?$/i.exec(url.trim());
  if (!m) return null;
  const query = m[1] ?? '';
  for (const part of query.split('&')) {
    const [k, v] = part.split('=');
    if (k === 'preset' && v) {
      try {
        return { presetId: decodeURIComponent(v.replace(/\+/g, ' ')) };
      } catch {
        return {};
      }
    }
  }
  return {};
}

/** Parse what Siri left in the App Group ({ at, presetId? }). Stale or malformed → null. */
export function parseLaunchJson(json: string, now: number): LaunchRequest | null {
  try {
    const data = JSON.parse(json) as { at?: unknown; presetId?: unknown };
    if (typeof data.at !== 'number' || now - data.at > LAUNCH_REQUEST_MAX_AGE_MS) return null;
    return typeof data.presetId === 'string' && data.presetId ? { presetId: data.presetId } : {};
  } catch {
    return null;
  }
}

/** The wheel a launch request builds. Unknown presets (deleted since) fall back to the usual spin, then Quick. */
export function launchCriteria(req: LaunchRequest, usual: UsualSpin, presets: Preset[]): SpinCriteria {
  const exists = (id: string | undefined) => !!id && presets.some((p) => p.id === id);
  if (exists(req.presetId)) return { kind: 'preset', presetId: req.presetId! };
  if (usual !== 'quick' && exists(usual)) return { kind: 'preset', presetId: usual };
  return { kind: 'quick' };
}

export function sameCriteria(a: SpinCriteria, b: SpinCriteria): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** The preset on the widget's second button: the chosen one if it still exists, else the first. */
export function widgetPresetOf(presets: Preset[], id: string | undefined): Preset | undefined {
  return presets.find((p) => p.id === id) ?? presets[0];
}

/** The theme's colors for one appearance, as the widget draws with them ("#RRGGBB"). */
export interface WidgetColors {
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  primaryInk: string;
  primarySoft: string;
  rim: string;
  outline: string;
  /** Logo spoke colors. */
  wheel: string[];
}

export interface WidgetTheme {
  light: WidgetColors;
  dark: WidgetColors;
  /** Outline width on buttons (0 = none). */
  line: number;
}

/** What the widget shows (read by targets/widget/NomwheelWidget.swift as WidgetState). */
export interface WidgetPayload {
  lastPick: { name: string; emoji: string; at: number } | null;
  preset: { id: string; name: string; emoji: string } | null;
  theme?: WidgetTheme;
}

export function widgetPayload(
  last: HistoryEntry | undefined,
  preset: Preset | undefined,
  theme?: WidgetTheme,
): WidgetPayload {
  return {
    ...(theme ? { theme } : null),
    lastPick: last
      ? {
          name: last.spotName,
          emoji: spotEmoji({ type: last.spotType, cuisines: last.cuisines }),
          at: Date.parse(last.at),
        }
      : null,
    preset: preset ? { id: preset.id, name: preset.name, emoji: preset.emoji } : null,
  };
}

/** Presets Siri can spin by name ("Spin Nomwheel for Date night"). */
export function siriPresets(presets: Preset[]): { id: string; name: string }[] {
  return presets.map((p) => ({ id: p.id, name: p.name }));
}
