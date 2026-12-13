// Nomwheel's looks. Gumball is the default; the rest are picked in Settings › Theme.
// Every theme has a light and a dark palette (the Appearance setting picks one).
//
// Contrast rules (checked by scripts/check-themes.mjs, WCAG AA 4.5:1 unless noted):
//   text / textMuted on background, surface and surfaceAlt
//   primaryText on primary (button labels), primaryInk on background, surface and primarySoft
//   hubText on hub
// `primary` is a fill color and may be too light to read as text: use `primaryInk` for text and icons.
// Wheel slice labels use `wheelInk` (same order as `wheel`) or pick black/white automatically.
//
// The seven originals are written out here; the theme packs are built from seed colors (packs.ts).

import { PACKS, type Pack, type PackThemeId, type ThemeSeed } from './packs';
import { derivePalette } from './palette';

export type ThemeId = 'gumball' | 'diner' | 'nightMarket' | 'stickerBook' | 'snackPack' | 'softPop' | 'squiggle' | PackThemeId;

export interface Colors {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  /** Hairlines and quiet borders. */
  border: string;
  /** Fill for the main button, selected chips and tiles. */
  primary: string;
  /** Text and icons on `primary`. */
  primaryText: string;
  /** The primary hue dark (or light) enough to read as text and icons. */
  primaryInk: string;
  /** Quiet fill for secondary buttons and icon circles. */
  primarySoft: string;
  accent: string;
  success: string;
  danger: string;
  star: string;
  /** Bold outlines on cards, buttons and the wheel (themes with `shape.line` > 0). */
  outline: string;
  /** Hard offset shadow (or glow) color. */
  shadow: string;
  wheel: string[];
  wheelInk?: string[];
  /** Logo spoke colors when the slice colors don't suit it (default: `wheel`). */
  logo?: string[];
  rim: string;
  sliceStroke: string;
  pointer: string;
  pointerStroke: string;
  hub: string;
  hubText: string;
}

export interface Shape {
  /** Outline width on cards, buttons, chips and tiles; 0 = soft hairline look. */
  line: number;
  /** Hard shadow offset in points; 0 = none. */
  shadow: number;
  /** Soft colored glow instead of a hard shadow (neon). */
  glow: boolean;
  rimWidth: number;
  sliceStroke: number;
}

export interface Typography {
  /** PostScript name of the display font (titles, buttons, tiles), or undefined for the system font. */
  display?: string;
  /** Font for slice labels on the wheel, or undefined for bold system text. */
  label?: string;
  /** Display fonts differ in width; sizes are multiplied by this. */
  scale: number;
  uppercase: boolean;
  /** Decoration on screen titles. */
  titleEffect: 'none' | 'hardShadow' | 'glow';
}

/** Theme-specific ornament: see components/ThemeDecor.tsx. */
export type Decor = 'none' | 'checker' | 'neon' | 'tape' | 'starburst' | 'squiggle' | 'art';

export interface ThemeDef {
  id: ThemeId;
  name: string;
  tagline: string;
  light: Colors;
  dark: Colors;
  shape: Shape;
  type: Typography;
  decor: Decor;
}

const INK = '#111111';

// ---------------------------------------------------------------- Gumball (default)

const gumball: ThemeDef = {
  id: 'gumball',
  name: 'Gumball',
  tagline: 'Bold outlines, candy pop',
  light: {
    background: '#E8DEFF',
    surface: '#FFFFFF',
    surfaceAlt: '#F4EFFF',
    text: INK,
    textMuted: '#463C5E',
    border: '#C9BCEB',
    primary: '#FF6B6B',
    primaryText: INK,
    primaryInk: '#A8201A',
    primarySoft: '#FFE1E1',
    accent: '#FFD93D',
    success: '#0B6E46',
    danger: '#B3261E',
    star: '#B7791F',
    outline: INK,
    shadow: INK,
    wheel: ['#FF6B6B', '#FFD93D', '#4ECDC4', '#6C5CE7', '#FF9FF3', '#1DD1A1', '#FF9F43', '#54A0FF'],
    wheelInk: [INK, INK, INK, '#FFFFFF', INK, INK, INK, INK],
    rim: INK,
    sliceStroke: INK,
    pointer: '#FFFFFF',
    pointerStroke: INK,
    hub: '#FFFFFF',
    hubText: INK,
  },
  dark: {
    background: '#1A1530',
    surface: '#262043',
    surfaceAlt: '#302858',
    text: '#F6F2FF',
    textMuted: '#BDB4DC',
    border: '#463C70',
    primary: '#FF7B7B',
    primaryText: INK,
    primaryInk: '#FF9F9F',
    primarySoft: '#4A2437',
    accent: '#FFD93D',
    success: '#3DDC97',
    danger: '#FF8A80',
    star: '#FFD93D',
    outline: '#EFEAFF',
    shadow: '#7C6CF0',
    wheel: ['#FF6B6B', '#FFD93D', '#4ECDC4', '#6A55E6', '#FF9FF3', '#1DD1A1', '#FF9F43', '#54A0FF'],
    wheelInk: [INK, INK, INK, '#FFFFFF', INK, INK, INK, INK],
    rim: '#EFEAFF',
    sliceStroke: '#1A1530',
    pointer: '#FFFFFF',
    pointerStroke: INK,
    hub: '#262043',
    hubText: '#F6F2FF',
  },
  shape: { line: 2.5, shadow: 4, glow: false, rimWidth: 7, sliceStroke: 3 },
  type: { display: 'BricolageGrotesque-ExtraBold', label: 'BricolageGrotesque-ExtraBold', scale: 1, uppercase: false, titleEffect: 'none' },
  decor: 'none',
};

// ---------------------------------------------------------------- Diner

const diner: ThemeDef = {
  id: 'diner',
  name: 'Diner',
  tagline: 'Retro cherry, mint and checker',
  light: {
    background: '#BFE6D8',
    surface: '#FFFFFF',
    surfaceAlt: '#E4F5EE',
    text: INK,
    textMuted: '#1F3B33',
    border: '#93C9B6',
    primary: '#C8102E',
    primaryText: '#FFFFFF',
    primaryInk: '#A50D26',
    primarySoft: '#FAD4DA',
    accent: '#FFC93C',
    success: '#0B6E46',
    danger: '#A50D26',
    star: '#8A5A00',
    outline: INK,
    shadow: INK,
    wheel: ['#C8102E', '#FFFFFF', '#FFC93C', '#0F7C75'],
    wheelInk: ['#FFFFFF', INK, INK, '#FFFFFF'],
    rim: INK,
    sliceStroke: INK,
    pointer: '#FFC93C',
    pointerStroke: INK,
    hub: '#DDE3E8',
    hubText: '#A50D26',
  },
  dark: {
    background: '#0F2620',
    surface: '#173A31',
    surfaceAlt: '#1E4A3F',
    text: '#F4FFF9',
    textMuted: '#A9D4C5',
    border: '#2E5E51',
    primary: '#FF5A6E',
    primaryText: INK,
    primaryInk: '#FF8C9A',
    primarySoft: '#4A1A23',
    accent: '#FFC93C',
    success: '#4CD68F',
    danger: '#FF8C9A',
    star: '#FFC93C',
    outline: '#E6ECEF',
    shadow: '#8E0B20',
    wheel: ['#D42A44', '#F4F1EA', '#FFC93C', '#14A39A'],
    wheelInk: ['#FFFFFF', INK, INK, INK],
    rim: '#E6ECEF',
    sliceStroke: '#0F2620',
    pointer: '#FFC93C',
    pointerStroke: INK,
    hub: '#DDE3E8',
    hubText: '#A50D26',
  },
  shape: { line: 2, shadow: 4, glow: false, rimWidth: 8, sliceStroke: 2 },
  type: { display: 'BowlbyOneSC-Regular', scale: 0.86, uppercase: false, titleEffect: 'hardShadow' },
  decor: 'checker',
};

// ---------------------------------------------------------------- Night Market

const nightMarket: ThemeDef = {
  id: 'nightMarket',
  name: 'Night Market',
  tagline: 'Dark, neon signage',
  light: {
    background: '#F6F3FF',
    surface: '#FFFFFF',
    surfaceAlt: '#EEE9FB',
    text: '#1A1433',
    textMuted: '#585274',
    border: '#D6CFEE',
    primary: '#C8105F',
    primaryText: '#FFFFFF',
    primaryInk: '#B00E54',
    primarySoft: '#FFE0EE',
    accent: '#0B8A80',
    success: '#0B6E46',
    danger: '#B3261E',
    star: '#946200',
    outline: '#D6CFEE',
    shadow: '#FF4F98',
    wheel: ['#FF4F98', '#26E8D8', '#FFC23D', '#B8FF3D', '#A98BFF', '#FF8A3D'],
    rim: '#C8105F',
    sliceStroke: '#FFFFFF',
    pointer: '#1A1433',
    pointerStroke: '#FFFFFF',
    hub: '#FFFFFF',
    hubText: '#B00E54',
  },
  dark: {
    background: '#0D0A1A',
    surface: '#17122C',
    surfaceAlt: '#221A3D',
    text: '#F5F1FF',
    textMuted: '#B3ABD3',
    border: '#3A3160',
    primary: '#FF4F98',
    primaryText: '#1A0611',
    primaryInk: '#FF7FB4',
    primarySoft: '#3A1430',
    accent: '#26E8D8',
    success: '#3DDC97',
    danger: '#FF7F8A',
    star: '#FFC23D',
    outline: '#3A3160',
    shadow: '#FF4F98',
    wheel: ['#22193F', '#1A1433'],
    wheelInk: ['#FF4F98', '#26E8D8'],
    logo: ['#FF4F98', '#26E8D8', '#FFC23D', '#B8FF3D', '#A98BFF'],
    rim: '#FF4F98',
    sliceStroke: '#0D0A1A',
    pointer: '#FFC23D',
    pointerStroke: '#0D0A1A',
    hub: '#0D0A1A',
    hubText: '#26E8D8',
  },
  shape: { line: 1.5, shadow: 0, glow: true, rimWidth: 4, sliceStroke: 2 },
  type: { display: 'Unbounded-Bold', scale: 0.84, uppercase: false, titleEffect: 'glow' },
  decor: 'neon',
};

// ---------------------------------------------------------------- Sticker Book

const stickerBook: ThemeDef = {
  id: 'stickerBook',
  name: 'Sticker Book',
  tagline: 'Die-cut stickers and tape',
  light: {
    background: '#CDE7FF',
    surface: '#FFFFFF',
    surfaceAlt: '#EAF4FF',
    text: INK,
    textMuted: '#38405A',
    border: '#A9CBEB',
    primary: '#FF8A8A',
    primaryText: INK,
    primaryInk: '#A8201A',
    primarySoft: '#FFE2E2',
    accent: '#FFE27A',
    success: '#0B6E46',
    danger: '#B3261E',
    star: '#8A5A00',
    outline: INK,
    shadow: 'rgba(17,17,17,0.28)',
    wheel: ['#FF8A8A', '#FFE27A', '#9BE5C9', '#8FC3FF', '#F7B5E0', '#FFB870', '#C7B5FF', '#B8EE8E'],
    rim: INK,
    sliceStroke: '#FFFFFF',
    pointer: '#FF8A8A',
    pointerStroke: INK,
    hub: '#FFFFFF',
    hubText: INK,
  },
  dark: {
    background: '#10213A',
    surface: '#1B2F4E',
    surfaceAlt: '#243C60',
    text: '#F2F7FF',
    textMuted: '#AFC1DB',
    border: '#35507A',
    primary: '#FF9C9C',
    primaryText: INK,
    primaryInk: '#FFB3B3',
    primarySoft: '#4A2430',
    accent: '#FFE27A',
    success: '#3DDC97',
    danger: '#FF8A80',
    star: '#FFE27A',
    outline: '#F2F7FF',
    shadow: 'rgba(0,0,0,0.55)',
    wheel: ['#FF8A8A', '#FFE27A', '#9BE5C9', '#8FC3FF', '#F7B5E0', '#FFB870', '#C7B5FF', '#B8EE8E'],
    rim: '#F2F7FF',
    sliceStroke: '#10213A',
    pointer: '#FF8A8A',
    pointerStroke: '#F2F7FF',
    hub: '#1B2F4E',
    hubText: '#F2F7FF',
  },
  shape: { line: 2, shadow: 3, glow: false, rimWidth: 5, sliceStroke: 3 },
  type: { display: 'BagelFatOne-Regular', label: 'BricolageGrotesque-ExtraBold', scale: 0.94, uppercase: false, titleEffect: 'none' },
  decor: 'tape',
};

// ---------------------------------------------------------------- Snack Pack

const snackPack: ThemeDef = {
  id: 'snackPack',
  name: 'Snack Pack',
  tagline: 'Fast-food yellow, red and black',
  light: {
    background: '#FFD400',
    surface: '#FFFFFF',
    surfaceAlt: '#FFF3B0',
    text: INK,
    textMuted: '#3A2E00',
    border: '#D9B400',
    primary: '#E4002B',
    primaryText: '#FFFFFF',
    primaryInk: '#A8001F',
    primarySoft: '#FFE3E8',
    accent: INK,
    success: '#0B6E46',
    danger: '#A8001F',
    star: INK,
    outline: INK,
    shadow: INK,
    wheel: ['#E4002B', '#FFFFFF', INK, '#FFF3B0'],
    wheelInk: ['#FFFFFF', INK, '#FFD400', INK],
    rim: INK,
    sliceStroke: INK,
    pointer: '#FFFFFF',
    pointerStroke: INK,
    hub: '#E4002B',
    hubText: '#FFFFFF',
  },
  dark: {
    background: '#141414',
    surface: '#222222',
    surfaceAlt: '#2C2C2C',
    text: '#FFF8D6',
    textMuted: '#D9CC8F',
    border: '#3A3A3A',
    primary: '#FFD400',
    primaryText: INK,
    primaryInk: '#FFD400',
    primarySoft: '#3A3200',
    accent: '#E4002B',
    success: '#4CD68F',
    danger: '#FF6B81',
    star: '#FFD400',
    outline: '#FFD400',
    shadow: '#E4002B',
    wheel: ['#E4002B', '#FFD400', '#2C2C2C', '#FFF3B0'],
    wheelInk: ['#FFFFFF', INK, '#FFD400', INK],
    rim: '#FFD400',
    sliceStroke: '#141414',
    pointer: '#FFFFFF',
    pointerStroke: INK,
    hub: '#E4002B',
    hubText: '#FFFFFF',
  },
  shape: { line: 3, shadow: 5, glow: false, rimWidth: 8, sliceStroke: 3 },
  type: { display: 'TitanOne', label: 'TitanOne', scale: 0.92, uppercase: true, titleEffect: 'hardShadow' },
  decor: 'starburst',
};

// ---------------------------------------------------------------- Soft Pop

const softPop: ThemeDef = {
  id: 'softPop',
  name: 'Soft Pop',
  tagline: 'Pastel, rounded, gentle outlines',
  light: {
    background: '#F4F1FA',
    surface: '#FFFFFF',
    surfaceAlt: '#ECE7F6',
    text: '#1E1B2E',
    textMuted: '#4A4560',
    border: '#D9D2EA',
    primary: '#C9B6FF',
    primaryText: '#1E1B2E',
    primaryInk: '#5B3FD9',
    primarySoft: '#EDE5FF',
    accent: '#FFEFA1',
    success: '#0B6E46',
    danger: '#B3261E',
    star: '#8A5A00',
    outline: '#1E1B2E',
    shadow: '#1E1B2E',
    wheel: ['#FFC8A8', '#BDEFD6', '#BFDDFF', '#FFEFA1', '#DCCBFF', '#FFC6DD', '#B5ECEA', '#FFD9A8'],
    rim: '#1E1B2E',
    sliceStroke: '#1E1B2E',
    pointer: '#FFFFFF',
    pointerStroke: '#1E1B2E',
    hub: '#FFEFA1',
    hubText: '#1E1B2E',
  },
  dark: {
    background: '#1C1A26',
    surface: '#272433',
    surfaceAlt: '#312D40',
    text: '#F4F1FA',
    textMuted: '#B7B0CC',
    border: '#433D57',
    primary: '#B9A3FF',
    primaryText: '#1E1B2E',
    primaryInk: '#C9B6FF',
    primarySoft: '#3A3352',
    accent: '#F2DE85',
    success: '#3DDC97',
    danger: '#FF8A80',
    star: '#F2DE85',
    outline: '#CFC8E6',
    shadow: '#8E79E0',
    wheel: ['#F2B48F', '#9FDDBF', '#A3C6F2', '#F2DE85', '#C4AEF2', '#F2A9C5', '#94D9D6', '#F2C48F'],
    rim: '#CFC8E6',
    sliceStroke: '#1C1A26',
    pointer: '#F4F1FA',
    pointerStroke: '#1E1B2E',
    hub: '#F2DE85',
    hubText: '#1E1B2E',
  },
  shape: { line: 2, shadow: 3, glow: false, rimWidth: 4, sliceStroke: 2 },
  type: { display: 'Fredoka-Bold', label: 'Fredoka-Bold', scale: 1, uppercase: false, titleEffect: 'none' },
  decor: 'none',
};

// ---------------------------------------------------------------- 90s Squiggle

const squiggle: ThemeDef = {
  id: 'squiggle',
  name: '90s Squiggle',
  tagline: 'Teal swooshes, purple squiggles',
  light: {
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceAlt: '#E7F9FA',
    text: INK,
    textMuted: '#3D3654',
    border: '#BCE9EB',
    primary: '#11C5C9',
    primaryText: INK,
    primaryInk: '#3F2A8C',
    primarySoft: '#D5F5F6',
    accent: '#B03ABF',
    success: '#0B6E46',
    danger: '#B3261E',
    star: '#8A5A00',
    outline: INK,
    shadow: '#3F2A8C',
    wheel: ['#11C5C9', '#FFFFFF', '#3F2A8C', '#B03ABF'],
    wheelInk: [INK, INK, '#FFFFFF', '#FFFFFF'],
    rim: INK,
    sliceStroke: INK,
    pointer: '#FFFFFF',
    pointerStroke: INK,
    hub: '#FFFFFF',
    hubText: INK,
  },
  dark: {
    background: '#120E24',
    surface: '#1C1735',
    surfaceAlt: '#261F47',
    text: '#F4FBFF',
    textMuted: '#B6B0D2',
    border: '#3A3366',
    primary: '#11C5C9',
    primaryText: INK,
    primaryInk: '#4FE0E3',
    primarySoft: '#123B45',
    accent: '#D35BE0',
    success: '#3DDC97',
    danger: '#FF8A80',
    star: '#FFD93D',
    outline: '#F4FBFF',
    shadow: '#11C5C9',
    wheel: ['#11C5C9', '#F4FBFF', '#5B44C2', '#B03ABF'],
    wheelInk: [INK, INK, '#FFFFFF', '#FFFFFF'],
    rim: '#F4FBFF',
    sliceStroke: '#120E24',
    pointer: '#FFFFFF',
    pointerStroke: INK,
    hub: '#1C1735',
    hubText: '#F4FBFF',
  },
  shape: { line: 2.5, shadow: 4, glow: false, rimWidth: 7, sliceStroke: 3 },
  type: { display: 'BricolageGrotesque-ExtraBold', label: 'BricolageGrotesque-ExtraBold', scale: 1, uppercase: false, titleEffect: 'none' },
  decor: 'squiggle',
};

// ---------------------------------------------------------------- Theme packs

function packTheme(pack: Pack, seed: ThemeSeed): ThemeDef {
  return {
    id: seed.id,
    name: seed.name,
    tagline: seed.tagline,
    light: derivePalette(seed, 'light'),
    dark: derivePalette(seed, 'dark'),
    shape: pack.shape,
    type: { display: pack.font, label: pack.labelFont ?? pack.font, ...pack.type, titleEffect: 'none' },
    decor: 'art',
  };
}

export interface ThemeGroup {
  id: string;
  name: string;
  themes: ThemeDef[];
}

/** In Settings order: the originals, then each pack. */
export const THEME_GROUPS: ThemeGroup[] = [
  { id: 'originals', name: 'Originals', themes: [gumball, diner, nightMarket, stickerBook, snackPack, softPop, squiggle] },
  ...PACKS.map((pack) => ({ id: pack.id, name: pack.name, themes: pack.themes.map((seed) => packTheme(pack, seed)) })),
];
export const THEMES: ThemeDef[] = THEME_GROUPS.flatMap((g) => g.themes);
export const DEFAULT_THEME: ThemeId = 'gumball';

export function themeById(id: string | undefined): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? gumball;
}
