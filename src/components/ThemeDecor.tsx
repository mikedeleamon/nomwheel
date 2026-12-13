import { Canvas, Path } from '@shopify/react-native-skia';
import { Image, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import { PACK_ART } from '@/theme/packArt';
import type { PackThemeId } from '@/theme/packs';

// Theme ornaments (ThemeDef.decor). All decorative: hidden from VoiceOver, never take touches.

const SQUIGGLE_HEADER = require('../../assets/decor/squiggle-header.png');
const SQUIGGLE_RESULT = require('../../assets/decor/squiggle-result.png');

/**
 * A pack theme's drawing, filling the screen behind everything else. Place it first in a screen's
 * outer view.
 */
export function ScreenArt() {
  const { def, scheme } = useTheme();
  if (def.decor !== 'art') return null;
  // The image sits in its own box: percentage sizes would otherwise leave out the screen's padding.
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}>
      <Image source={PACK_ART[def.id as PackThemeId][scheme]} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
    </View>
  );
}

/** Behind a screen title, from the top edge of the screen (90s Squiggle). */
export function TitleBackdrop() {
  const { def } = useTheme();
  const { width } = useWindowDimensions();
  if (def.decor !== 'squiggle') return null;
  return (
    <Image
      source={SQUIGGLE_HEADER}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top: 0, left: 0, width, height: (width * 190) / 390 }}
    />
  );
}

/** Under a screen title: the diner's checkerboard strip. */
export function TitleRule() {
  const { def, colors } = useTheme();
  const { width } = useWindowDimensions();
  if (def.decor !== 'checker') return null;
  const SQ = 10;
  const cols = Math.ceil(width / SQ);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height: SQ * 2, flexDirection: 'row', flexWrap: 'wrap', overflow: 'hidden', marginBottom: 8 }}>
      {Array.from({ length: cols * 2 }, (_, i) => {
        const dark = (Math.floor(i / cols) + (i % cols)) % 2 === 0;
        return <View key={i} style={{ width: SQ, height: SQ, backgroundColor: dark ? colors.outline : colors.surface }} />;
      })}
    </View>
  );
}

/** A strip of tape across the top of the wheel (Sticker Book). Place inside a relatively positioned box. */
export function Tape({ style }: { style?: StyleProp<ViewStyle> }) {
  const { def } = useTheme();
  if (def.decor !== 'tape') return null;
  return (
    <View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: 96,
          height: 26,
          backgroundColor: 'rgba(255,226,122,0.82)',
          transform: [{ rotate: '-4deg' }],
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: 'rgba(0,0,0,0.06)',
        },
        style,
      ]}
    />
  );
}

/** A 16-point burst, centered in a box of `size` (Snack Pack, behind the result badge). */
export function Starburst({ size }: { size: number }) {
  const { def, colors } = useTheme();
  if (def.decor !== 'starburst') return null;
  const c = size / 2;
  const pts: string[] = [];
  for (let i = 0; i < 32; i++) {
    const r = i % 2 === 0 ? c - 2 : c * 0.78;
    const a = (i / 32) * Math.PI * 2 - Math.PI / 2;
    pts.push(`${(c + r * Math.cos(a)).toFixed(1)} ${(c + r * Math.sin(a)).toFixed(1)}`);
  }
  const d = `M${pts.join(' L')} Z`;
  return (
    <Canvas pointerEvents="none" style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: '8deg' }] }}>
      <Path path={d} color={colors.accent === colors.outline ? colors.primary : colors.accent} />
      <Path path={d} color={colors.outline} style="stroke" strokeWidth={3} strokeJoin="round" />
    </Canvas>
  );
}

/** Full-width art behind the top of the result screen (90s Squiggle). */
export function ResultBackdrop() {
  const { def } = useTheme();
  const { width } = useWindowDimensions();
  if (def.decor === 'art') return <ScreenArt />;
  if (def.decor !== 'squiggle') return null;
  return (
    <Image
      source={SQUIGGLE_RESULT}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { width, height: (width * 330) / 390, bottom: undefined, right: undefined }]}
    />
  );
}
