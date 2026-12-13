import { useMemo } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { useActiveLook } from '@/stores/purchaseStore';
import { useSettingsStore } from '@/stores/settingsStore';

import { themeById, type Colors, type Shape, type ThemeDef, type Typography } from './themes';

export { DEFAULT_THEME, THEME_GROUPS, THEMES, themeById } from './themes';
export type { Colors, Decor, Shape, ThemeDef, ThemeGroup, ThemeId, Typography } from './themes';

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 18, xl: 28, pill: 999 } as const;

export interface Theme {
  scheme: 'light' | 'dark';
  colors: Colors;
  def: ThemeDef;
  shape: Shape;
  type: Typography;
}

export function resolveTheme(def: ThemeDef, scheme: 'light' | 'dark'): Theme {
  return { scheme, colors: scheme === 'dark' ? def.dark : def.light, def, shape: def.shape, type: def.type };
}

/**
 * The active theme (Settings › Theme, or a locked look being previewed) in the active appearance
 * (Settings › Appearance).
 */
export function useTheme(): Theme {
  const system = useColorScheme();
  const pref = useSettingsStore((s) => s.theme);
  const look = useActiveLook();
  const scheme: 'light' | 'dark' = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
  return useMemo(() => resolveTheme(themeById(look), scheme), [look, scheme]);
}

// ---------- Style helpers (use inside makeStyles factories) ----------

/** Border for cards, buttons and chips: the theme's bold outline, or a quiet hairline. */
export function outlined(t: Theme): ViewStyle {
  return t.shape.line > 0
    ? { borderWidth: t.shape.line, borderColor: t.colors.outline }
    : { borderWidth: 1, borderColor: t.colors.border };
}

/**
 * A backing plate in the background color, for small text that can scroll over a theme's background
 * art. It shrinks to the text and sits where `align` says.
 */
export function plate(t: Theme, align: 'center' | 'flex-start' = 'center'): TextStyle {
  return t.def.decor === 'art'
    ? {
        alignSelf: align,
        backgroundColor: `${t.colors.background}D9`,
        borderRadius: radius.sm,
        overflow: 'hidden',
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        // Keeps a left-aligned line's text where it was.
        ...(align === 'flex-start' ? { marginLeft: -spacing.sm } : null),
      }
    : {};
}

/** For a title that sits straight on a theme's background art: a halo in the background color. */
export function overArt(t: Theme): TextStyle {
  return t.def.decor === 'art'
    ? { textShadowColor: t.colors.background, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 6 }
    : {};
}

/** The theme's lift: a hard offset shadow, a neon glow, or nothing. `scale` shrinks it for small things. */
export function lifted(t: Theme, scale = 1): ViewStyle {
  if (t.shape.glow) {
    return { shadowColor: t.colors.shadow, shadowOpacity: 0.5, shadowRadius: 10 * scale, shadowOffset: { width: 0, height: 0 } };
  }
  if (t.shape.shadow > 0) {
    const d = Math.max(1, Math.round(t.shape.shadow * scale));
    return { shadowColor: t.colors.shadow, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: d, height: d } };
  }
  return {};
}

/**
 * Display text in the theme's font (titles, buttons, tiles). Custom fonts carry their own weight, so
 * `weight` only applies to the system font.
 */
export function display(t: Theme, size: number, weight: TextStyle['fontWeight'] = '800'): TextStyle {
  return {
    fontSize: Math.round(size * t.type.scale),
    ...(t.type.display ? { fontFamily: t.type.display } : { fontWeight: weight }),
    ...(t.type.uppercase ? { textTransform: 'uppercase' } : null),
  };
}

/**
 * Define themed styles once, outside the component:
 *   const useStyles = makeStyles((c, t) => ({ root: { backgroundColor: c.background, ...outlined(t) } }));
 *   const styles = useStyles();
 */
type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

export function makeStyles<const T extends NamedStyles>(factory: (c: Colors, t: Theme) => T) {
  return function useStyles(): T {
    const theme = useTheme();
    return useMemo(() => StyleSheet.create(factory(theme.colors, theme)) as T, [theme]);
  };
}
