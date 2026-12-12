import { Canvas, Circle, Path } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import Ionicons from '@/components/Icon';
import { haptic } from '@/lib/haptics';
import { makeStyles, radius, resolveTheme, spacing, THEMES, useTheme, type ThemeDef, type ThemeId } from '@/theme';

const WHEEL = 46;

/** A tiny wheel in a theme's own colors. */
function MiniWheel({ def, scheme }: { def: ThemeDef; scheme: 'light' | 'dark' }) {
  const c = scheme === 'dark' ? def.dark : def.light;
  const slices = useMemo(() => {
    // Night Market's dark slices barely show at this size: use its neon label colors instead.
    const pal = c.logo && c.wheel.length < 3 ? c.logo : c.wheel;
    const n = 6;
    const r = WHEEL / 2 - 3;
    const m = WHEEL / 2;
    return Array.from({ length: n }, (_, i) => {
      const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
      return {
        d: `M${m} ${m} L${m + r * Math.cos(a0)} ${m + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${m + r * Math.cos(a1)} ${m + r * Math.sin(a1)} Z`,
        fill: pal[i % pal.length],
      };
    });
  }, [c]);
  return (
    <Canvas style={{ width: WHEEL, height: WHEEL }}>
      {slices.map((s) => (
        <Path key={s.d} path={s.d} color={s.fill} />
      ))}
      {slices.map((s) => (
        <Path key={`${s.d}-e`} path={s.d} color={c.sliceStroke} style="stroke" strokeWidth={def.shape.line > 0 ? 1.5 : 1} />
      ))}
      <Circle cx={WHEEL / 2} cy={WHEEL / 2} r={WHEEL / 2 - 3} color={c.rim} style="stroke" strokeWidth={def.shape.line > 0 ? 3 : 2} />
      <Circle cx={WHEEL / 2} cy={WHEEL / 2} r={6} color={c.hub} />
      <Circle cx={WHEEL / 2} cy={WHEEL / 2} r={6} color={c.rim} style="stroke" strokeWidth={1.5} />
    </Canvas>
  );
}

/** Settings › Theme: every look, each card drawn in its own colors (in the current light/dark mode). */
export function ThemePicker({ value, onChange }: { value: ThemeId; onChange: (id: ThemeId) => void }) {
  const styles = useStyles();
  const { scheme } = useTheme();
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {THEMES.map((def) => {
        const t = resolveTheme(def, scheme);
        const c = t.colors;
        const selected = def.id === value;
        const bold = def.shape.line > 0;
        return (
          <Pressable
            key={def.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`${def.name}. ${def.tagline}`}
            onPress={() => {
              if (!selected) haptic.select();
              onChange(def.id);
            }}
            style={({ pressed }) => [styles.cell, pressed && { opacity: 0.85 }]}>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: c.background,
                  borderWidth: (bold ? def.shape.line : 1) + (selected ? 1.5 : 0),
                  borderColor: bold ? c.outline : c.border,
                },
                def.shape.glow
                  ? { shadowColor: c.shadow, shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }
                  : def.shape.shadow > 0
                    ? { shadowColor: c.shadow, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 3, height: 3 } }
                    : null,
              ]}>
              <View style={styles.top}>
                <MiniWheel def={def} scheme={scheme} />
                {selected ? (
                  <View style={[styles.check, { backgroundColor: c.primary, borderColor: bold ? c.outline : c.primary }]}>
                    <Ionicons name="checkmark" size={16} color={c.primaryText} />
                  </View>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={[
                  styles.name,
                  { color: c.text },
                  def.type.display
                    ? { fontFamily: def.type.display, fontSize: Math.round(18 * def.type.scale) }
                    : { fontWeight: '800' },
                  def.type.uppercase && { textTransform: 'uppercase' },
                ]}>
                {def.name}
              </Text>
              <Text style={[styles.tagline, { color: c.textMuted }]} numberOfLines={2}>
                {def.tagline}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  cell: { width: '48%' },
  card: { borderRadius: radius.lg, padding: spacing.md, gap: spacing.xs, minHeight: 128 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.xs },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 18, color: c.text },
  tagline: { fontSize: 13, lineHeight: 17 },
}));
