import { Canvas, Group, Path } from '@shopify/react-native-skia';
import { BlurView } from 'expo-blur';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { SymbolView, type SymbolWeight } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptic } from '@/lib/haptics';
import { FOLD_PAD, useAdaptiveLayout, type AdaptiveLayout } from '@/lib/layout';
import { spacing, useTheme } from '@/theme';
import { tabBarBottom, tabBarLook, type TabBarLook } from '@/theme/tabBar';

// 24-unit line icons from the aesthetic boards. Spin keeps the SF Symbol it had in the native bar.
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const ICONS = {
  index: '',
  spots: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2.5 1.5-3.5 4-3.5 7.5 0 1.5 1 2.5 3.5 2.5',
  history: `${circle(12, 12, 9)}M12 7v5l3 2`,
  settings: `M4 7h9M17 7h3M4 17h3M11 17h9${circle(15, 7, 2)}${circle(9, 17, 2)}`,
} as const;
type TabName = keyof typeof ICONS;
const LABELS: Record<TabName, string> = { index: 'Spin', spots: 'Spots', history: 'History', settings: 'Settings' };

const ICON = 22;
/** Usual distance from the bar to the screen's sides. */
const BAR_SIDE = 20;
/** Widest the bar gets on a big display: four tabs don't need more. */
const BAR_MAX = 520;

/**
 * Where the bar sits across the screen. Folded or on a phone: full width, clear of the rail.
 * Open and tall: centered, below the fold. Open and wide: in the right pane, so it never crosses the fold.
 */
function barSpan(layout: AdaptiveLayout): ViewStyle {
  const { kind, width, insets } = layout;
  const left = Math.max(BAR_SIDE, insets.left);
  const right = Math.max(BAR_SIDE, insets.right);
  if (kind === 'sideBySide') {
    const start = width / 2 + FOLD_PAD;
    return { marginLeft: start, width: Math.min(BAR_MAX, width - start - right) };
  }
  if (kind === 'stacked') return { alignSelf: 'center', width: Math.min(BAR_MAX, width - left - right) };
  return { marginLeft: left, marginRight: right };
}

// The selection pill moves like the system's glass tab bar: the edge in front races ahead and the
// trailing edge catches up, so the pill stretches mid-move and settles with a small overshoot.
const LEAD = { damping: 22, stiffness: 320, mass: 0.7 };
const TRAIL = { damping: 22, stiffness: 160, mass: 0.9 };
const BLEND = { damping: 20, stiffness: 220, mass: 0.8 };

/** Matches the SF Symbol's weight to the theme's line icons. */
function symbolWeight(stroke: number): SymbolWeight {
  if (stroke >= 2.6) return 'bold';
  if (stroke >= 2.5) return 'semibold';
  if (stroke >= 2.2) return 'medium';
  return 'regular';
}

/** Space a tab's scroll content needs at the bottom so its last row clears the floating bar. */
export function useTabBarClearance(): number {
  const { def, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const look = tabBarLook(def.id, scheme);
  // Scroll views already add the bottom safe-area inset (contentInsetAdjustmentBehavior).
  return tabBarBottom(insets.bottom) + look.height + (look.shadow?.y ?? 0) + spacing.lg - insets.bottom;
}

/** The floating tab bar, drawn per theme (see theme/tabBar.ts). */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { def, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const layout = useAdaptiveLayout();
  const reduceMotion = useReducedMotion();
  const look = tabBarLook(def.id, scheme);
  const s = barStyles(look);

  const routes = state.routes.filter((r) => r.name in ICONS);
  const focusedKey = state.routes[state.index]?.key;
  const active = Math.max(0, routes.findIndex((r) => r.key === focusedKey));

  // Pill edges in points within the row, and the selection position in tab units (for colors).
  const [rowWidth, setRowWidth] = useState(0);
  const left = useSharedValue(0);
  const right = useSharedValue(0);
  const pos = useSharedValue(active);
  const placed = useRef(false);

  useEffect(() => {
    if (rowWidth === 0) return;
    const cell = rowWidth / routes.length;
    const toLeft = active * cell;
    const toRight = toLeft + cell;
    if (!placed.current || reduceMotion) {
      placed.current = true;
      left.set(toLeft);
      right.set(toRight);
      pos.set(active);
      return;
    }
    const movingRight = toLeft > left.get();
    left.set(withSpring(toLeft, movingRight ? TRAIL : LEAD));
    right.set(withSpring(toRight, movingRight ? LEAD : TRAIL));
    pos.set(withSpring(active, BLEND));
  }, [active, rowWidth, routes.length, reduceMotion, left, right, pos]);

  // The overshoot never carries the pill past the bar's ends.
  const pillStyle = useAnimatedStyle(() => {
    const l = Math.max(0, left.get());
    const r = Math.min(rowWidth, right.get());
    return { left: l, width: Math.max(0, r - l) };
  });

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}>
      <View accessibilityRole="tablist" style={[s.bar, barSpan(layout), { marginBottom: tabBarBottom(insets.bottom) }]}>
        {look.blur ? (
          <>
            <BlurView pointerEvents="none" tint={look.blur.tint} intensity={look.blur.intensity} style={StyleSheet.absoluteFill} />
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: look.background }]} />
          </>
        ) : null}
        <View style={s.row} onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
          {rowWidth > 0 ? (
            <Animated.View pointerEvents="none" style={[s.slider, pillStyle]}>
              <View style={s.ring}>
                <View style={s.pill} />
              </View>
            </Animated.View>
          ) : null}
          {routes.map((route, index) => {
            const name = route.name as TabName;
            const focused = index === active;
            const onPress = () => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                haptic.select();
                navigateToTab(route.key);
              }
            };
            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={LABELS[name]}
                style={s.cell}>
                <TabContent name={name} index={index} pos={pos} focused={focused} look={look} s={s} />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** Icon and label, blending from the idle to the selected color as the pill arrives. */
function TabContent({
  name,
  index,
  pos,
  focused,
  look,
  s,
}: {
  name: TabName;
  index: number;
  pos: SharedValue<number>;
  focused: boolean;
  look: TabBarLook;
  s: ReturnType<typeof barStyles>;
}) {
  const idle = look.color;
  const on = look.active.color;
  const amount = useDerivedValue(() => Math.max(0, 1 - Math.abs(pos.get() - index)));
  const color = useDerivedValue(() => interpolateColor(amount.get(), [0, 1], [idle, on]));
  const labelStyle = useAnimatedStyle(() => ({ color: color.get() }));
  const onStyle = useAnimatedStyle(() => ({ opacity: amount.get() }));
  const offStyle = useAnimatedStyle(() => ({ opacity: 1 - amount.get() }));

  return (
    <>
      {name === 'index' ? (
        // The native bar's symbol: outline when idle, filled when selected, cross-faded.
        <View style={{ width: ICON, height: ICON }}>
          <Animated.View style={[StyleSheet.absoluteFill, offStyle]}>
            <SymbolView name="arrow.clockwise.circle" size={ICON} tintColor={idle} weight={symbolWeight(look.stroke)} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, onStyle]}>
            <SymbolView name="arrow.clockwise.circle.fill" size={ICON} tintColor={on} weight={symbolWeight(look.stroke)} />
          </Animated.View>
        </View>
      ) : (
        <Canvas style={{ width: ICON, height: ICON }} pointerEvents="none">
          <Group transform={[{ scale: ICON / 24 }]}>
            <Path path={ICONS[name]} color={color} style="stroke" strokeWidth={look.stroke} strokeCap="round" strokeJoin="round" />
          </Group>
        </Canvas>
      )}
      <Animated.Text style={[s.label, focused ? s.labelActive : null, labelStyle]} numberOfLines={1}>
        {LABELS[name]}
      </Animated.Text>
    </>
  );
}

function barStyles(look: TabBarLook) {
  const ring = look.active.ring;
  const bar: ViewStyle = {
    height: look.height,
    padding: look.padding,
    borderRadius: look.radius,
    // A frosted bar paints its tint over the blur instead, and clips both to its corners.
    ...(look.blur ? { overflow: 'hidden' } : { backgroundColor: look.background }),
    borderWidth: look.borderWidth,
    borderColor: look.borderColor,
    ...(look.shadow
      ? { shadowColor: look.shadow.color, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: look.shadow.x, height: look.shadow.y } }
      : null),
  };
  const labelBase: TextStyle = {
    fontSize: look.fontSize,
    ...(look.font ? { fontFamily: look.font } : { fontWeight: look.weight }),
    ...(look.uppercase ? { textTransform: 'uppercase', letterSpacing: 0.3 } : null),
  };
  return {
    bar,
    row: { flex: 1, flexDirection: 'row' } as ViewStyle,
    cell: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: look.gap } as ViewStyle,
    slider: { position: 'absolute', top: 0, bottom: 0 } as ViewStyle,
    // The pill fills its slot; a sticker ring sits just outside it.
    ring: {
      position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
      margin: ring ? -ring.width : 0,
      borderRadius: look.active.radius + (ring?.width ?? 0),
      borderWidth: ring?.width ?? 0,
      borderColor: ring?.color,
    } as ViewStyle,
    pill: {
      flex: 1,
      borderRadius: look.active.radius,
      backgroundColor: look.active.fill,
      borderWidth: look.active.borderWidth,
      borderColor: look.active.borderColor,
    } as ViewStyle,
    label: labelBase,
    labelActive: (look.font
      ? look.activeFont ? { fontFamily: look.activeFont } : {}
      : { fontWeight: look.activeWeight }) as TextStyle,
  };
}
