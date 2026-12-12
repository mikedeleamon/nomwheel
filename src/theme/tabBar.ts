// The floating tab bar, one look per theme. Light values are taken from the aesthetic-direction
// boards (Night Market's board is its dark look); the other dark looks follow each theme's dark
// palette. Measurements are in points, as on the 390 × 844 boards.

import type { ThemeId } from './themes';

export interface TabBarLook {
  height: number;
  radius: number;
  padding: number;
  background: string;
  borderWidth: number;
  borderColor?: string;
  /** Hard offset shadow; omitted for none. */
  shadow?: { color: string; x: number; y: number };
  /** Selected tab: a filled pill. */
  active: {
    fill: string;
    color: string;
    radius: number;
    borderWidth: number;
    borderColor?: string;
    /** Sticker edge: a thin outer ring around the pill's (white) border. */
    ring?: { color: string; width: number };
  };
  /** Icon and label color of the other tabs. */
  color: string;
  /** Label font: a bundled family, or undefined for the system font at `weight`. */
  font?: string;
  fontSize: number;
  weight: '500' | '600' | '700' | '800';
  activeWeight: '600' | '700' | '800' | '900';
  uppercase: boolean;
  /** Icon stroke width (24-unit icon grid). */
  stroke: number;
  /** Space between icon and label. */
  gap: number;
}

type Looks = { light: TabBarLook; dark: TabBarLook };

const INK = '#111111';
const BRICOLAGE = 'BricolageGrotesque-ExtraBold';

const gumball: Looks = {
  light: {
    height: 66, radius: 22, padding: 5, background: '#FFFFFF', borderWidth: 3, borderColor: INK,
    shadow: { color: INK, x: 4, y: 4 },
    active: { fill: '#4ECDC4', color: INK, radius: 16, borderWidth: 2.5, borderColor: INK },
    color: INK, font: BRICOLAGE, fontSize: 11, weight: '700', activeWeight: '800', uppercase: false, stroke: 2.5, gap: 1,
  },
  dark: {
    height: 66, radius: 22, padding: 5, background: '#262043', borderWidth: 3, borderColor: '#EFEAFF',
    shadow: { color: '#7C6CF0', x: 4, y: 4 },
    active: { fill: '#4ECDC4', color: INK, radius: 16, borderWidth: 2.5, borderColor: '#EFEAFF' },
    color: '#F6F2FF', font: BRICOLAGE, fontSize: 11, weight: '700', activeWeight: '800', uppercase: false, stroke: 2.5, gap: 1,
  },
};

const diner: Looks = {
  light: {
    height: 64, radius: 32, padding: 5, background: '#FFFFFF', borderWidth: 2.5, borderColor: INK,
    shadow: { color: INK, x: 4, y: 4 },
    active: { fill: '#FFC93C', color: INK, radius: 26, borderWidth: 0 },
    color: INK, fontSize: 11, weight: '600', activeWeight: '700', uppercase: false, stroke: 2.2, gap: 1,
  },
  dark: {
    height: 64, radius: 32, padding: 5, background: '#173A31', borderWidth: 2.5, borderColor: '#E6ECEF',
    shadow: { color: '#8E0B20', x: 4, y: 4 },
    active: { fill: '#FFC93C', color: INK, radius: 26, borderWidth: 0 },
    color: '#F4FFF9', fontSize: 11, weight: '600', activeWeight: '700', uppercase: false, stroke: 2.2, gap: 1,
  },
};

const nightMarket: Looks = {
  light: {
    height: 64, radius: 20, padding: 4, background: '#FFFFFF', borderWidth: 1, borderColor: '#D6CFEE',
    active: { fill: 'rgba(11,138,128,0.12)', color: '#0B7A71', radius: 16, borderWidth: 0 },
    color: '#585274', fontSize: 11, weight: '500', activeWeight: '600', uppercase: false, stroke: 2, gap: 2,
  },
  // The board's bar is rgba(28,22,52,0.78) over a blur; this is that color resting on the background.
  dark: {
    height: 64, radius: 20, padding: 4, background: '#19132E', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    active: { fill: 'rgba(38,232,216,0.12)', color: '#26E8D8', radius: 16, borderWidth: 0 },
    color: '#B3ABD3', fontSize: 11, weight: '500', activeWeight: '600', uppercase: false, stroke: 2, gap: 2,
  },
};

const stickerBook: Looks = {
  light: {
    height: 66, radius: 33, padding: 5, background: '#FFFFFF', borderWidth: 2, borderColor: INK,
    shadow: { color: 'rgba(17,17,17,0.2)', x: 3, y: 4 },
    active: { fill: '#9BE5C9', color: INK, radius: 26, borderWidth: 3, borderColor: '#FFFFFF', ring: { color: INK, width: 1.5 } },
    color: INK, font: BRICOLAGE, fontSize: 11, weight: '700', activeWeight: '800', uppercase: false, stroke: 2.5, gap: 1,
  },
  dark: {
    height: 66, radius: 33, padding: 5, background: '#1B2F4E', borderWidth: 2, borderColor: '#F2F7FF',
    shadow: { color: 'rgba(0,0,0,0.55)', x: 3, y: 4 },
    active: { fill: '#9BE5C9', color: INK, radius: 26, borderWidth: 3, borderColor: '#FFFFFF', ring: { color: INK, width: 1.5 } },
    color: '#F2F7FF', font: BRICOLAGE, fontSize: 11, weight: '700', activeWeight: '800', uppercase: false, stroke: 2.5, gap: 1,
  },
};

const snackPack: Looks = {
  light: {
    height: 64, radius: 32, padding: 5, background: INK, borderWidth: 0,
    shadow: { color: '#E4002B', x: 4, y: 4 },
    active: { fill: '#FFD400', color: INK, radius: 27, borderWidth: 0 },
    color: '#FFFFFF', fontSize: 10, weight: '800', activeWeight: '900', uppercase: true, stroke: 2.6, gap: 1,
  },
  // On the near-black dark background the black bar needs the yellow outline to stand out.
  dark: {
    height: 64, radius: 32, padding: 5, background: INK, borderWidth: 2.5, borderColor: '#FFD400',
    shadow: { color: '#E4002B', x: 4, y: 4 },
    active: { fill: '#FFD400', color: INK, radius: 27, borderWidth: 0 },
    color: '#FFFFFF', fontSize: 10, weight: '800', activeWeight: '900', uppercase: true, stroke: 2.6, gap: 1,
  },
};

const softPop: Looks = {
  light: {
    height: 64, radius: 24, padding: 5, background: '#FFFFFF', borderWidth: 2, borderColor: '#1E1B2E',
    shadow: { color: '#1E1B2E', x: 3, y: 3 },
    active: { fill: '#FFC8A8', color: '#1E1B2E', radius: 18, borderWidth: 0 },
    color: '#1E1B2E', font: 'Fredoka-Bold', fontSize: 12, weight: '600', activeWeight: '700', uppercase: false, stroke: 2.2, gap: 1,
  },
  dark: {
    height: 64, radius: 24, padding: 5, background: '#272433', borderWidth: 2, borderColor: '#CFC8E6',
    shadow: { color: '#8E79E0', x: 3, y: 3 },
    active: { fill: '#FFC8A8', color: '#1E1B2E', radius: 18, borderWidth: 0 },
    color: '#F4F1FA', font: 'Fredoka-Bold', fontSize: 12, weight: '600', activeWeight: '700', uppercase: false, stroke: 2.2, gap: 1,
  },
};

const squiggle: Looks = {
  light: {
    height: 66, radius: 22, padding: 5, background: '#FFFFFF', borderWidth: 3, borderColor: INK,
    shadow: { color: '#3F2A8C', x: 4, y: 4 },
    active: { fill: '#B03ABF', color: '#FFFFFF', radius: 16, borderWidth: 2.5, borderColor: INK },
    color: INK, font: BRICOLAGE, fontSize: 11, weight: '700', activeWeight: '800', uppercase: false, stroke: 2.5, gap: 1,
  },
  dark: {
    height: 66, radius: 22, padding: 5, background: '#1C1735', borderWidth: 3, borderColor: '#F4FBFF',
    shadow: { color: '#11C5C9', x: 4, y: 4 },
    active: { fill: '#B03ABF', color: '#FFFFFF', radius: 16, borderWidth: 2.5, borderColor: '#F4FBFF' },
    color: '#F4FBFF', font: BRICOLAGE, fontSize: 11, weight: '700', activeWeight: '800', uppercase: false, stroke: 2.5, gap: 1,
  },
};

const LOOKS: Record<ThemeId, Looks> = { gumball, diner, nightMarket, stickerBook, snackPack, softPop, squiggle };

export function tabBarLook(id: ThemeId, scheme: 'light' | 'dark'): TabBarLook {
  return LOOKS[id][scheme];
}

/** Distance from the screen's bottom edge to the bar (the boards use 28 on a 34-pt home-indicator inset). */
export function tabBarBottom(insetBottom: number): number {
  return insetBottom > 0 ? Math.max(insetBottom - 6, 12) : 16;
}
