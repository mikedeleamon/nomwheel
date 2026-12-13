import { BlurMask, Canvas, Circle, Path } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { useImperativeHandle, useMemo, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, Text, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { FLICK, type Segment, type SpinPlan } from '@/domain/wheel';
import { display, lifted, useTheme } from '@/theme';

export type { SpinFeel } from '@/domain/wheel';

export interface WheelHandle {
  /** Current rotation in degrees (clockwise). */
  rotation: () => number;
  /** Run a planned spin, overshooting by `settle` degrees and rocking back. Resolves when it stops. */
  spin: (plan: SpinPlan, settle: number) => Promise<void>;
  /** Spotlight the winning slice (others dim, its outline pulses); null clears it. */
  reveal: (spotId: string | null) => void;
}

export interface WheelLabel {
  spotId: string;
  text: string;
}

/** Releases are measured over the last stretch of the drag; a finger held still this long has no flick. */
const FLICK_WINDOW_MS = 100;
/** A coasting wheel loses speed by this factor per millisecond (Reanimated's withDecay). */
const COAST_DECELERATION = 0.995;
/** Below this speed a release isn't an attempted flick, so no hint. */
const NUDGE_SPEED = 60;
/** Rock back from the overshoot at the end of a spin. */
export const SETTLE_MS = 380;
/** How much the losing slices dim when the winner is revealed. */
const REVEAL_DIM = 0.6;
const POINTER_W = 32;
const POINTER_H = 38;

const unwrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/**
 * A slice label that fades while another slice is revealed. The fade style stays attached all the
 * time: detaching an animated style leaves its last opacity on the view (labels stuck dimmed).
 */
function SliceLabel({
  spotId,
  reveal,
  dim,
  style,
  children,
}: {
  spotId: string;
  reveal: SharedValue<string>;
  dim: SharedValue<number>;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const fade = useAnimatedStyle(() => {
    const id = reveal.get();
    return { opacity: id !== '' && id !== spotId ? 1 - dim.get() * REVEAL_DIM : 1 };
  });
  return (
    <Animated.View pointerEvents="none" style={[style, fade]}>
      {children}
    </Animated.View>
  );
}

/**
 * A number that changes when `content` changed while the screen was out of view. On a real iPhone,
 * Skia can leave the old drawing up after a canvas changes on a hidden tab, so the labels end up on
 * the previous slices. Keying the canvases on this draws them afresh on the way back.
 */
function useRepaintKey(content: string): number {
  const focused = useIsFocused();
  const [seen, setSeen] = useState({ focused, content, key: 0 });
  if (!focused) {
    if (seen.focused) setSeen({ ...seen, focused });
  } else if (!seen.focused) {
    setSeen({ focused, content, key: content === seen.content ? seen.key : seen.key + 1 });
  } else if (content !== seen.content) {
    setSeen({ ...seen, content });
  }
  return seen.key;
}

/** Slice colors from the palette, never repeating a color next to itself (including wrap-around). */
export function sliceColors(n: number, palette: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    let c = palette[i % palette.length];
    const prev = out[i - 1];
    const first = out[0];
    if (c === prev || (i === n - 1 && n > 1 && c === first)) {
      c = palette.find((p) => p !== prev && p !== first) ?? c;
    }
    out.push(c);
  }
  return out;
}

/** Dark or light label text, whichever reads better on the slice color. */
function autoLabelColor(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.35 ? '#111111' : '#FFFFFF';
}

function slicePath(c: number, r: number, start: number, sweep: number): string {
  if (sweep >= 359.99) {
    return `M${c - r} ${c} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  }
  const a0 = ((start - 90) * Math.PI) / 180;
  const a1 = ((start + sweep - 90) * Math.PI) / 180;
  const x0 = c + r * Math.cos(a0);
  const y0 = c + r * Math.sin(a0);
  const x1 = c + r * Math.cos(a1);
  const y1 = c + r * Math.sin(a1);
  return `M${c} ${c} L${x0} ${y0} A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x1} ${y1} Z`;
}

function fontSizeFor(n: number): number {
  if (n <= 6) return 15;
  if (n <= 10) return 13;
  if (n <= 16) return 11;
  return 9;
}

export function Wheel({
  ref,
  segments,
  labels,
  size,
  disabled,
  onTick,
  onSpinRequest,
  onWeakFlick,
  onHoldChange,
  accessibilityLabel,
}: {
  ref?: Ref<WheelHandle>;
  segments: Segment[];
  labels: WheelLabel[];
  size: number;
  disabled?: boolean;
  /** Called on the JS thread each time a slice edge passes the pointer, with the wheel's speed (deg/s). */
  onTick: (speed: number) => void;
  /** Tap (velocity 0: a standard spin) or flick (signed deg/s, + is clockwise). */
  onSpinRequest: (velocity: number) => void;
  /** A release that tried to flick but was too slow to count. */
  onWeakFlick?: () => void;
  /** A finger went down on / came up from the wheel (lock the page's scrolling meanwhile). */
  onHoldChange?: (held: boolean) => void;
  accessibilityLabel: string;
}) {
  const theme = useTheme();
  const { colors } = theme;
  const repaintKey = useRepaintKey(segments.map((s) => `${s.spotId}:${s.sweep}`).join());
  // Remount the canvases on a theme change too: the same Skia problem (see useRepaintKey).
  const canvasKey = `${theme.def.id}-${theme.scheme}-${repaintKey}`;
  const reduceMotion = useReducedMotion();
  const rotation = useSharedValue(0);
  /** 1 while the wheel is being dragged, coasting or spinning: slice edges tick only then. */
  const active = useSharedValue(0);
  /** Measured angular speed, deg/s (signed). */
  const velocity = useSharedValue(0);
  const lastRotation = useSharedValue(0);
  /** Pointer deflection in degrees, pivoting at its top. */
  const pointer = useSharedValue(0);
  /** Reveal: 0 = normal, 1 = losers dimmed. `glow` pulses the winner's outline. */
  const dim = useSharedValue(0);
  const glow = useSharedValue(0);
  const [revealId, setRevealId] = useState<string | null>(null);
  // The revealed slice for the label fade (UI thread); '' = no reveal.
  const revealSv = useSharedValue('');
  const c = size / 2;
  const { shape, type } = theme;
  const rim = shape.rimWidth;
  // Leave room for the hard shadow (or glow) inside `size`.
  const pad = shape.glow ? 8 : shape.shadow;
  const r = c - rim / 2 - pad;

  const clearReveal = () => {
    cancelAnimation(dim);
    cancelAnimation(glow);
    dim.value = 0;
    glow.value = 0;
    revealSv.value = '';
    setRevealId(null);
  };

  useImperativeHandle(ref, () => ({
    rotation: () => rotation.value,
    reveal: (spotId) => {
      if (!spotId) return clearReveal();
      setRevealId(spotId);
      revealSv.value = spotId;
      dim.value = withTiming(1, { duration: 220 });
      glow.value = reduceMotion
        ? 1
        : withSequence(
            withTiming(1, { duration: 160 }),
            withTiming(0.35, { duration: 180 }),
            withTiming(1, { duration: 160 }),
            withTiming(0.35, { duration: 180 }),
            withTiming(1, { duration: 200 }),
          );
    },
    spin: (plan, settle) =>
      new Promise<void>((resolve) => {
        clearReveal();
        cancelAnimation(rotation);
        active.value = 1;
        const done = (finished?: boolean) => {
          'worklet';
          active.value = 0;
          // Keep the number small between spins; the visible angle doesn't change.
          if (finished) rotation.value = rotation.value % 360;
          scheduleOnRN(resolve);
        };
        const main = { duration: plan.durationMs, easing: Easing.out(Easing.poly(plan.power)), reduceMotion: ReduceMotion.Never };
        rotation.value =
          settle > 0
            ? withSequence(
                withTiming(plan.target + plan.direction * settle, main),
                withTiming(plan.target, { duration: SETTLE_MS, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.Never }, done),
              )
            : withTiming(plan.target, main, done);
      }),
  }));

  // Track the wheel's angular speed every frame, for pointer kicks and tick strength.
  useFrameCallback((frame) => {
    const dt = frame.timeSincePreviousFrame ?? 16;
    const now = rotation.value;
    if (dt > 0) velocity.value = velocity.value * 0.4 + (((now - lastRotation.value) * 1000) / dt) * 0.6;
    lastRotation.value = now;
  });

  // Tick whenever the pointer crosses into another slice; the edge flicks the pointer aside.
  const starts = useMemo(() => segments.map((s) => s.start), [segments]);
  useAnimatedReaction(
    () => {
      const a = ((-rotation.value % 360) + 360) % 360;
      let idx = starts.length - 1;
      for (let i = 1; i < starts.length; i++) {
        if (a < starts[i]) {
          idx = i - 1;
          break;
        }
      }
      return idx;
    },
    (idx, prev) => {
      if (prev === null || idx === prev || active.value !== 1) return;
      const speed = Math.abs(velocity.value);
      if (!reduceMotion) {
        // Clockwise, the wheel's top edge moves right and pushes the pointer's tip right (a negative
        // rotation about its top). Faster edges hit harder; at speed the pointer barely recovers between hits.
        const dir = velocity.value < 0 ? -1 : 1;
        const kick = -dir * Math.min(30, 8 + speed / 60);
        pointer.value = withSequence(
          withTiming(kick, { duration: 35 }),
          withSpring(0, { damping: 7, stiffness: 320, mass: 0.6 }),
        );
      }
      scheduleOnRN(onTick, speed);
    },
    [starts, onTick, reduceMotion],
  );

  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));
  const pointerStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${pointer.value}deg` }] }));
  const dimOpacity = useDerivedValue(() => dim.value * REVEAL_DIM);
  const glowOpacity = useDerivedValue(() => glow.value);
  const glowWidth = useDerivedValue(() => 3 + glow.value * 3);

  const fills = useMemo(() => sliceColors(segments.length, colors.wheel), [segments.length, colors.wheel]);
  const inkFor = (fill: string) => {
    const i = colors.wheel.indexOf(fill);
    return (i >= 0 ? colors.wheelInk?.[i] : undefined) ?? autoLabelColor(fill);
  };
  const paths = useMemo(() => segments.map((s) => slicePath(c, r, s.start, s.sweep)), [segments, c, r]);
  // A reveal for a slice that's no longer on the wheel shows nothing.
  const winnerIdx = revealId ? segments.findIndex((s) => s.spotId === revealId) : -1;
  const losersPath = winnerIdx >= 0 ? paths.filter((_, i) => i !== winnerIdx).join(' ') : '';
  const winnerPath = winnerIdx >= 0 ? slicePath(c, r - rim / 2 - 1, segments[winnerIdx].start, segments[winnerIdx].sweep) : '';
  const dividers = useMemo(() => {
    if (segments.length < 2) return '';
    return segments
      .map((s) => {
        const a = ((s.start - 90) * Math.PI) / 180;
        return `M${c} ${c} L${c + r * Math.cos(a)} ${c + r * Math.sin(a)}`;
      })
      .join(' ');
  }, [segments, c, r]);

  const labelById = useMemo(() => new Map(labels.map((l) => [l.spotId, l.text])), [labels]);
  const fontSize = fontSizeFor(segments.length);
  const hubSize = Math.round(size * 0.24);
  const inner = hubSize / 2 + 4;
  const outer = r - rim - 4;
  const labelWidth = outer - inner;

  // Drag: the wheel follows the finger around its center. Release: a fast flick spins (from the finger's
  // speed and direction), a slow one just coasts and stops, a tap spins at a standard speed.
  const wheelView = useRef<ComponentRef<typeof View>>(null);
  const drag = useRef({
    cx: 0,
    cy: 0,
    start: 0,
    angle: 0,
    turned: 0,
    x0: 0,
    y0: 0,
    moved: false,
    samples: [] as { t: number; rot: number }[],
  });

  const locate = () => {
    const d = drag.current;
    const node = wheelView.current;
    if (!node) return;
    if (typeof node.getBoundingClientRect === 'function') {
      const rect = node.getBoundingClientRect();
      d.cx = rect.x + rect.width / 2;
      d.cy = rect.y + rect.height / 2;
    } else {
      node.measureInWindow((x, y, w, h) => {
        d.cx = x + w / 2;
        d.cy = y + h / 2;
      });
    }
  };
  const angleOf = (e: GestureResponderEvent) => {
    const d = drag.current;
    const dx = e.nativeEvent.pageX - d.cx;
    const dy = e.nativeEvent.pageY - d.cy;
    return { deg: (Math.atan2(dx, -dy) * 180) / Math.PI, radius: Math.hypot(dx, dy) };
  };
  /** Signed deg/s over the last stretch of the drag; 0 if the finger had stopped. */
  const releaseSpeed = () => {
    const { samples } = drag.current;
    const now = Date.now();
    const recent = samples.filter((p) => now - p.t <= FLICK_WINDOW_MS);
    if (recent.length < 2) return 0;
    const first = recent[0];
    const last = recent[recent.length - 1];
    const dt = (last.t - first.t) / 1000;
    return dt > 0 ? (last.rot - first.rot) / dt : 0;
  };
  const finish = (allowSpin: boolean) => {
    onHoldChange?.(false);
    const d = drag.current;
    if (!d.moved) {
      active.set(0);
      if (allowSpin) onSpinRequest(0);
      return;
    }
    const speed = Math.max(-FLICK.max, Math.min(FLICK.max, releaseSpeed()));
    if (allowSpin && Math.abs(speed) >= FLICK.min) {
      active.set(0);
      onSpinRequest(speed);
      return;
    }
    if (Math.abs(speed) >= NUDGE_SPEED) onWeakFlick?.();
    rotation.set(
      withDecay({ velocity: speed, deceleration: COAST_DECELERATION }, (finished) => {
        'worklet';
        active.value = 0;
        if (finished) rotation.value = rotation.value % 360;
      }),
    );
  };
  const grant = (e: GestureResponderEvent) => {
    // Grabbing a coasting wheel stops it in your hand.
    cancelAnimation(rotation);
    onHoldChange?.(true);
    locate();
    const d = drag.current;
    d.start = rotation.get();
    d.angle = angleOf(e).deg;
    d.turned = 0;
    d.x0 = e.nativeEvent.pageX;
    d.y0 = e.nativeEvent.pageY;
    d.moved = false;
    d.samples = [{ t: Date.now(), rot: d.start }];
    active.set(1);
  };
  const move = (e: GestureResponderEvent) => {
    const d = drag.current;
    const { deg, radius } = angleOf(e);
    const step = unwrap(deg - d.angle);
    d.angle = deg;
    if (!d.moved && Math.hypot(e.nativeEvent.pageX - d.x0, e.nativeEvent.pageY - d.y0) >= 10) d.moved = true;
    // Near the middle, tiny finger moves swing the angle wildly; ignore them.
    if (radius < size * 0.12) return;
    d.turned += step;
    const rot = d.start + d.turned;
    rotation.set(rot);
    d.samples.push({ t: Date.now(), rot });
    if (d.samples.length > 12) d.samples.shift();
  };

  return (
    <View
      style={{ width: size, height: size + 14 }}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Spins the wheel"
      accessibilityState={{ disabled, busy: disabled }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => {
        if (!disabled) onSpinRequest(0);
      }}>
      <View
        ref={wheelView}
        style={{ width: size, height: size, marginTop: 14 }}
        onStartShouldSetResponder={() => !disabled}
        onResponderTerminationRequest={() => false}
        onResponderGrant={grant}
        onResponderMove={move}
        onResponderRelease={() => finish(true)}
        onResponderTerminate={() => finish(false)}>
        {/* Shadow / glow: outside the spinning layer so it stays put. */}
        {shape.shadow > 0 || shape.glow ? (
          <Canvas key={canvasKey} pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}>
            {shape.glow ? (
              <Circle cx={c} cy={c} r={r} color={colors.shadow} style="stroke" strokeWidth={rim + 4} opacity={0.8}>
                <BlurMask blur={10} style="normal" />
              </Circle>
            ) : (
              <Circle cx={c + shape.shadow} cy={c + shape.shadow} r={r + rim / 2} color={colors.shadow} />
            )}
          </Canvas>
        ) : null}
        <Animated.View style={[{ width: size, height: size }, spinStyle]}>
          <Canvas key={canvasKey} style={{ position: 'absolute', width: size, height: size }}>
            {paths.map((d, i) => (
              <Path key={segments[i].spotId} path={d} color={fills[i]} />
            ))}
            {dividers ? (
              <Path path={dividers} color={colors.sliceStroke} style="stroke" strokeWidth={shape.sliceStroke} />
            ) : null}
            {losersPath ? <Path path={losersPath} color={colors.background} opacity={dimOpacity} /> : null}
            {winnerPath ? (
              <Path
                path={winnerPath}
                color={colors.text}
                style="stroke"
                strokeJoin="round"
                strokeWidth={glowWidth}
                opacity={glowOpacity}
              />
            ) : null}
            <Circle cx={c} cy={c} r={r} color={colors.rim} style="stroke" strokeWidth={rim} />
          </Canvas>
          {segments.map((s, i) => {
            const mid = s.start + s.sweep / 2;
            const rad = (mid * Math.PI) / 180;
            const rc = (inner + outer) / 2;
            const x = c + rc * Math.sin(rad);
            const y = c - rc * Math.cos(rad);
            // Thin slices get a shorter, smaller label so it stays inside the slice.
            const arc = ((s.sweep * Math.PI) / 180) * rc;
            const fs = Math.max(8, Math.min(fontSize, arc * 0.6));
            return (
              <SliceLabel
                key={s.spotId}
                spotId={s.spotId}
                reveal={revealSv}
                dim={dim}
                style={[
                  {
                    position: 'absolute',
                    left: x - labelWidth / 2,
                    top: y - fs,
                    width: labelWidth,
                    height: fs * 2,
                    justifyContent: 'center',
                    transform: [{ rotate: `${mid - 90}deg` }],
                  },
                ]}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.6}
                  style={{
                    fontSize: fs,
                    ...(type.label ? { fontFamily: type.label } : { fontWeight: '700' }),
                    textAlign: 'right',
                    color: inkFor(fills[i]),
                  }}>
                  {labelById.get(s.spotId) ?? ''}
                </Text>
              </SliceLabel>
            );
          })}
        </Animated.View>

        {/* Hub: fixed in the middle, also a spin button. */}
        <Pressable
          accessible={false}
          disabled={disabled}
          onPress={() => onSpinRequest(0)}
          style={({ pressed }) => ({
            position: 'absolute',
            left: c - hubSize / 2,
            top: c - hubSize / 2,
            width: hubSize,
            height: hubSize,
            borderRadius: hubSize / 2,
            borderWidth: Math.max(3, shape.line + 1),
            borderColor: colors.rim,
            backgroundColor: colors.hub,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.85 : 1,
            ...(shape.shadow > 0 || shape.glow
              ? lifted(theme, 0.6)
              : { shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } }),
          })}>
          <Text
            style={{
              ...display(theme, Math.round(hubSize * 0.2), '900'),
              color: colors.hubText,
              letterSpacing: type.display ? 0.5 : 1,
            }}>
            {disabled ? '' : 'SPIN'}
          </Text>
        </Pressable>
      </View>

      {/* Pointer: hangs at 12 o'clock, pivoting at its top so slice edges can flick it aside. */}
      <Animated.View
        pointerEvents="none"
        style={[
          { position: 'absolute', top: 0, left: c - POINTER_W / 2, width: POINTER_W, height: POINTER_H, transformOrigin: 'center top' },
          pointerStyle,
        ]}>
        <Canvas key={canvasKey} style={{ width: POINTER_W, height: POINTER_H }}>
          <Path path="M4 4 Q16 -1 28 4 L16 36 Z" color={colors.pointer} />
          <Path path="M4 4 Q16 -1 28 4 L16 36 Z" color={colors.pointerStroke} style="stroke" strokeWidth={shape.line > 0 ? 2.5 : 2} strokeJoin="round" />
        </Canvas>
      </Animated.View>
    </View>
  );
}
