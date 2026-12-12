import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useMemo } from 'react';

import { useTheme } from '@/theme';

/** Design size of the logo; every measurement below is in these units. */
const UNIT = 220;
const RIM = 6;
const SPOKE_W = 14;
const HUB_R = 38;
const HUB_RIM = 4;

/** SVG path for a bar through the centre, rotated `deg` clockwise from vertical. */
function barPath(deg: number): string {
  const c = UNIT / 2;
  const a = (deg * Math.PI) / 180;
  const ux = Math.sin(a);
  const uy = -Math.cos(a);
  const px = -uy;
  const py = ux;
  const L = UNIT / 2;
  const W = SPOKE_W / 2;
  const pts = [
    [c + ux * L + px * W, c + uy * L + py * W],
    [c + ux * L - px * W, c + uy * L - py * W],
    [c - ux * L - px * W, c - uy * L - py * W],
    [c - ux * L + px * W, c - uy * L + py * W],
  ];
  return `M${pts.map((p) => p.map((n) => n.toFixed(2)).join(' ')).join(' L')} Z`;
}

const BARS = Array.from({ length: 8 }, (_, i) => barPath(i * 22.5));

/**
 * The Nomwheel logo: a rimmed wheel with 16 colored spokes and an empty hub.
 * Same geometry as the app icon (scripts/make-icons.py).
 */
export function Logo({ size = 40 }: { size?: number }) {
  const { colors, def, scheme } = useTheme();
  const scale = size / UNIT;
  // Spokes in the theme's slice colors, minus any that vanish against the face.
  const spokes = useMemo(() => {
    const own = (colors.logo ?? colors.wheel).filter((x) => x.toLowerCase() !== colors.surface.toLowerCase());
    return own.length ? own : colors.wheel;
  }, [colors]);
  const c = UNIT / 2;
  const face = useMemo(() => {
    const r = c - RIM;
    return `M${c - r} ${c} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  }, [c]);

  return (
    // Keyed by theme: a canvas whose colors change while its tab is hidden can keep the old drawing.
    <Canvas key={`${def.id}-${scheme}`} style={{ width: size, height: size }} accessibilityLabel="Nomwheel logo" accessibilityRole="image">
      <Group transform={[{ scale }]}>
        <Circle cx={c} cy={c} r={c} color={colors.rim} />
        <Circle cx={c} cy={c} r={c - RIM} color={colors.surface} />
        <Group clip={face}>
          {BARS.map((d, i) => (
            <Path key={d} path={d} color={spokes[i % spokes.length]} opacity={0.9} />
          ))}
        </Group>
        <Circle cx={c} cy={c} r={HUB_R} color={colors.rim} />
        <Circle cx={c} cy={c} r={HUB_R - HUB_RIM} color={colors.surface} />
      </Group>
    </Canvas>
  );
}
