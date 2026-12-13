// Derives a pack theme's full palette from its seed colors, keeping every text pair at WCAG AA.
import type { ThemeSeed } from './packs';
import type { Colors } from './themes';

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** `t` of the way from `a` to `b`. */
export function mix(a: string, b: string, t: number): string {
  const [from, to] = [channels(a), channels(b)];
  return `#${from.map((v, i) => Math.round(v + (to[i] - v) * t).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Nudge `fg` toward black or white until it reads on every background. */
function readable(fg: string, backgrounds: string[], toward: string): string {
  let c = fg;
  for (let i = 1; i <= 25 && backgrounds.some((bg) => contrast(c, bg) < 4.5); i++) c = mix(fg, toward, i * 0.04);
  return c;
}

/** A fill and the label color on it, adjusting the fill if neither dark nor white reads. */
export function labelled(fill: string, ink: string): { fill: string; ink: string } {
  if (contrast(ink, fill) >= contrast('#FFFFFF', fill)) return { fill: readable(fill, [ink], '#FFFFFF'), ink };
  return { fill: readable(fill, ['#FFFFFF'], '#000000'), ink: '#FFFFFF' };
}

export function derivePalette(seed: ThemeSeed, scheme: 'light' | 'dark'): Colors {
  const dark = scheme === 'dark';
  const { ink } = seed;
  const background = dark ? seed.dbg : seed.bg;
  const surface = dark ? mix(seed.dbg, '#FFFFFF', 0.07) : '#FFFFFF';
  const surfaceAlt = dark ? mix(seed.dbg, '#FFFFFF', 0.12) : mix('#FFFFFF', seed.bg, 0.45);
  const text = dark ? mix('#FFFFFF', seed.bg, 0.25) : ink;
  const backgrounds = [background, surface, surfaceAlt];
  const away = dark ? '#FFFFFF' : '#000000';
  const main = labelled((dark && seed.dprimary) || seed.primary, ink);
  const primarySoft = mix(main.fill, surface, dark ? 0.72 : 0.8);
  // In the dark, pale slices glare and near-black ones vanish, so pull both in.
  const night = (c: string) => (luminance(c) < 0.015 ? mix(c, '#FFFFFF', 0.14) : mix(c, seed.dbg, luminance(c) > 0.55 ? 0.14 : 0.05));
  const slices = seed.wheel.map((c) => labelled(dark ? night(c) : c, ink));
  const outline = dark ? mix(text, background, 0.18) : ink;
  return {
    background,
    surface,
    surfaceAlt,
    text,
    textMuted: readable(mix(text, background, 0.28), backgrounds, away),
    border: mix(surface, text, 0.2),
    primary: main.fill,
    primaryText: main.ink,
    primaryInk: readable(main.fill, [background, surface, primarySoft], away),
    primarySoft,
    // A deep accent would vanish into a dark tab bar.
    accent: dark && contrast(seed.accent, surface) < 2 ? main.fill : seed.accent,
    success: readable(dark ? '#3DDC97' : '#0B6E46', [surface], away),
    danger: readable(dark ? '#FF8A80' : '#B3261E', [surface], away),
    star: readable(dark ? '#FFD93D' : '#8A5A00', [surface], away),
    outline,
    shadow: dark ? main.fill : ink,
    wheel: slices.map((s) => s.fill),
    wheelInk: slices.map((s) => s.ink),
    rim: outline,
    sliceStroke: dark ? background : ink,
    pointer: '#FFFFFF',
    pointerStroke: ink,
    hub: surface,
    hubText: text,
  };
}
