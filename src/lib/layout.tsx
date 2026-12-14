import * as ScreenOrientation from 'expo-screen-orientation';
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { Dimensions, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme';

/**
 * Adaptive layout for phones, the iPhone Duo and Android foldables.
 *
 * - compact: a phone, the Duo's outer display, or a narrow window in Split View. One column.
 * - sideBySide: a big display (the Duo open), held wide or upright. Left and right panes that meet
 *   at the middle. Held wide, that's where the fold is, so half open it reads as a book.
 *
 * Layout comes from the window, never from the hinge, so nothing changes as the hinge moves.
 */
export type LayoutKind = 'compact' | 'sideBySide';

/** The short side a window needs before it gets two panes. The Duo's inner display is 669pt. */
const EXPANDED_MIN = 600;
/** Space between content and the fold, on each side of it. */
export const FOLD_PAD = spacing.xl;
/** Widest the wheel gets on a big display. */
export const WHEEL_MAX_EXPANDED = 560;

export interface AdaptiveLayout {
  kind: LayoutKind;
  width: number;
  height: number;
  insets: EdgeInsets;
  /** Content padding for each side of the whole window: the system margin, or more where the rail is. */
  edge: { left: number; right: number };
}

/** Side padding: never less than the usual margin, and always clear of the rail or cutout. */
export const sidePad = (inset: number) => Math.max(spacing.lg, inset);

export function useAdaptiveLayout(): AdaptiveLayout {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return useMemo(() => {
    // The fold is at the middle of the display, so a pane split only lines up with it when the
    // window fills the display. A window that shares the display (Split View) stays one column.
    const screen = Dimensions.get('screen');
    const fills = Math.abs(screen.width - width) < 2 && Math.abs(screen.height - height) < 2;
    const big = Math.min(width, height) >= EXPANDED_MIN;
    const kind: LayoutKind = big && fills ? 'sideBySide' : 'compact';
    return { kind, width, height, insets, edge: { left: sidePad(insets.left), right: sidePad(insets.right) } };
  }, [width, height, insets]);
}

/** No iPhone screen is wider than 440pt. The Duo's outer display is 466pt and its inner one 669pt. */
const PHONE_MAX = 450;

/** Whether this display is too wide to be an ordinary phone's: the Duo, folded or open. */
export function useFoldableDisplay() {
  // Re-renders when the display changes (fold, unfold).
  useWindowDimensions();
  const screen = Dimensions.get('screen');
  return Math.min(screen.width, screen.height) > PHONE_MAX;
}

/**
 * Phones stay upright, as before. The Duo is never locked, folded or open: a portrait lock held while
 * it's folded would keep the inner display upright after you unfold it, though you're holding it
 * wide. Open, it gets a real side-by-side layout. On iOS 27 a resizable app's lock is only a
 * preference; the layout copes either way.
 */
export function useOrientationPolicy() {
  const free = useFoldableDisplay();
  useEffect(() => {
    const change = free
      ? ScreenOrientation.unlockAsync()
      : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    change.catch(() => {});
  }, [free]);
}

// ---------- Panes ----------

export type Pane = 'only' | 'first' | 'second';

interface PaneInfo {
  pane: Pane;
  kind: LayoutKind;
  /** Padding that keeps this pane's content clear of the screen edges, the rail and the fold. */
  pad: { left: number; right: number; top: number; bottom: number };
  /** Whether a screen title sits in this pane (and so takes care of the top inset). */
  hasTop: boolean;
  /** Whether the floating tab bar sits over this pane's bottom. */
  hasTabBar: boolean;
}

const PaneContext = createContext<PaneInfo | null>(null);

function paneInfo(layout: AdaptiveLayout, pane: Pane): PaneInfo {
  const { kind, insets, edge } = layout;
  if (pane === 'only' || kind === 'compact') {
    return {
      pane: 'only',
      kind,
      pad: { left: edge.left, right: edge.right, top: insets.top, bottom: insets.bottom },
      hasTop: true,
      hasTabBar: true,
    };
  }
  return pane === 'first'
    ? { pane, kind, pad: { left: edge.left, right: FOLD_PAD, top: insets.top, bottom: insets.bottom }, hasTop: true, hasTabBar: false }
    : { pane, kind, pad: { left: FOLD_PAD, right: edge.right, top: insets.top, bottom: insets.bottom }, hasTop: true, hasTabBar: true };
}

/**
 * The pane this component is drawn in. Outside of <FoldPanes>, the whole window. Screen titles,
 * lists and buttons read their side padding from here so they stay off the fold and out of the rail.
 */
export function usePane(): PaneInfo {
  const ctx = useContext(PaneContext);
  const layout = useAdaptiveLayout();
  return ctx ?? paneInfo(layout, 'only');
}

/** Horizontal padding for the current pane, as a style. */
export function usePanePadding(): ViewStyle {
  const { pad } = usePane();
  return { paddingLeft: pad.left, paddingRight: pad.right };
}

/**
 * Two panes side by side that meet exactly at the middle of the window (the fold, when it's held
 * wide). On a compact window, only `compact` renders (the phone layout).
 */
export function FoldPanes({
  layout,
  first,
  second,
  compact,
}: {
  layout: AdaptiveLayout;
  first: ReactNode;
  second: ReactNode;
  compact: ReactNode;
}) {
  const firstInfo = useMemo(() => paneInfo(layout, 'first'), [layout]);
  const secondInfo = useMemo(() => paneInfo(layout, 'second'), [layout]);
  if (layout.kind === 'compact') return <>{compact}</>;
  return (
    <View style={styles.panes}>
      {/* Half of the window, which fills the display: held wide, the fold line. */}
      <View style={[styles.pane, { width: layout.width / 2 }]}>
        <PaneContext.Provider value={firstInfo}>{first}</PaneContext.Provider>
      </View>
      <View style={[styles.pane, styles.rest]}>
        <PaneContext.Provider value={secondInfo}>{second}</PaneContext.Provider>
      </View>
    </View>
  );
}

/**
 * A screen title over an empty state. Open, the empty state (and its button) moves to the second
 * pane, so nothing sits centered on the fold.
 */
export function EmptyPanes({ layout, title, children }: { layout: AdaptiveLayout; title: ReactNode; children: ReactNode }) {
  return (
    <FoldPanes
      layout={layout}
      compact={
        <>
          {title}
          {children}
        </>
      }
      first={title}
      second={children}
    />
  );
}

const styles = StyleSheet.create({
  panes: { flex: 1, flexDirection: 'row' },
  pane: { overflow: 'hidden' },
  rest: { flex: 1 },
});
