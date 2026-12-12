import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

const DURATION_MS = 1700;
/** Points per second squared. */
const GRAVITY = 1100;

interface Piece {
  vx: number;
  vy: number;
  drag: number;
  size: number;
  round: boolean;
  color: string;
  spin: number;
  flutter: number;
}

/** Small seeded PRNG so the burst is the same every render (and render stays pure). */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A one-shot confetti burst from `origin` (points, in the parent's coordinates). Mount it to fire. */
export function Confetti({
  origin,
  colors,
  count = 70,
  seed = 7,
}: {
  origin: { x: number; y: number };
  colors: string[];
  count?: number;
  seed?: number;
}) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(1, { duration: DURATION_MS, easing: Easing.linear });
  }, [progress]);

  const pieces = useMemo<Piece[]>(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: count }, (_, i) => {
      // A fan that's mostly upward, a little to each side.
      const angle = ((-90 + (rand() - 0.5) * 150) * Math.PI) / 180;
      const speed = 420 + rand() * 520;
      return {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.6 + rand() * 0.5,
        size: 6 + rand() * 6,
        round: rand() < 0.3,
        color: colors[i % colors.length],
        spin: (rand() < 0.5 ? -1 : 1) * (360 + rand() * 900),
        flutter: 6 + rand() * 10,
      };
    });
  }, [count, seed, colors]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <ConfettiPiece key={i} piece={p} origin={origin} progress={progress} />
      ))}
    </View>
  );
}

function ConfettiPiece({
  piece,
  origin,
  progress,
}: {
  piece: Piece;
  origin: { x: number; y: number };
  progress: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const t = (progress.value * DURATION_MS) / 1000;
    // Air drag slows the sideways drift; gravity pulls everything down.
    const k = piece.drag;
    const x = (piece.vx / k) * (1 - Math.exp(-k * t));
    const y = (piece.vy / k) * (1 - Math.exp(-k * t)) + 0.5 * GRAVITY * t * t * 0.55;
    const fade = progress.value > 0.7 ? (1 - progress.value) / 0.3 : 1;
    return {
      opacity: progress.value === 0 ? 0 : fade,
      transform: [
        { translateX: origin.x + x - piece.size / 2 },
        { translateY: origin.y + y - piece.size / 2 },
        { rotate: `${piece.spin * t}deg` },
        { scaleX: Math.cos(t * piece.flutter) },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          width: piece.size,
          height: piece.round ? piece.size : piece.size * 0.55,
          borderRadius: piece.round ? piece.size / 2 : 1.5,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}
