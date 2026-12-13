import { PaintStyle, Skia } from '@shopify/react-native-skia';
import { useMemo, type ReactNode } from 'react';
import { FlatList, Image, PixelRatio, Pressable, Text, View } from 'react-native';

import Ionicons from '@/components/Icon';
import { haptic } from '@/lib/haptics';
import { makeStyles, plate, radius, resolveTheme, spacing, useTheme, type ThemeDef, type ThemeGroup, type ThemeId } from '@/theme';
import { PACK_THUMB } from '@/theme/packArt';
import type { PackThemeId } from '@/theme/packs';

const WHEEL = 46;

/**
 * A tiny wheel in a theme's own colors, drawn once off screen into a PNG and cached. Looks shows
 * 49 of these at once: as images they cost next to nothing, where 49 live Skia canvases held up
 * the push onto the screen by half a second and some never drew at all.
 */
export function MiniWheel({ def, scheme, size = WHEEL }: { def: ThemeDef; scheme: 'light' | 'dark'; size?: number }) {
  const uri = useMemo(() => wheelImage(def, scheme, size), [def, scheme, size]);
  return <Image source={{ uri, width: size, height: size }} style={{ width: size, height: size }} accessibilityIgnoresInvertColors />;
}

const wheels = new Map<string, string>();

function wheelImage(def: ThemeDef, scheme: 'light' | 'dark', size: number): string {
  const scale = PixelRatio.get();
  const key = `${def.id}:${scheme}:${size}:${scale}`;
  const hit = wheels.get(key);
  if (hit) return hit;

  const c = scheme === 'dark' ? def.dark : def.light;
  // Night Market's dark slices barely show at this size: use its neon label colors instead.
  const pal = c.logo && c.wheel.length < 3 ? c.logo : c.wheel;
  const px = Math.ceil(size * scale);
  const surface = Skia.Surface.Make(px, px);
  if (!surface) return '';
  const canvas = surface.getCanvas();
  canvas.scale(scale, scale);
  const paint = (color: string, stroke?: number) => {
    const p = Skia.Paint();
    p.setAntiAlias(true);
    p.setColor(Skia.Color(color));
    if (stroke) {
      p.setStyle(PaintStyle.Stroke);
      p.setStrokeWidth(stroke);
    }
    return p;
  };
  const n = 6;
  const m = size / 2;
  const r = m - 3;
  const bold = def.shape.line > 0;
  const edge = paint(c.sliceStroke, bold ? 1.5 : 1);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const path = Skia.Path.MakeFromSVGString(
      `M${m} ${m} L${m + r * Math.cos(a0)} ${m + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${m + r * Math.cos(a1)} ${m + r * Math.sin(a1)} Z`,
    );
    if (!path) continue;
    canvas.drawPath(path, paint(pal[i % pal.length]));
    canvas.drawPath(path, edge);
  }
  canvas.drawCircle(m, m, r, paint(c.rim, bold ? 3 : 2));
  canvas.drawCircle(m, m, 6, paint(c.hub));
  canvas.drawCircle(m, m, 6, paint(c.rim, 1.5));
  surface.flush();
  const uri = `data:image/png;base64,${surface.makeImageSnapshot().encodeToBase64()}`;
  wheels.set(key, uri);
  return uri;
}

/** How wide a look's card is on a shelf: about two and a bit fit on a phone, so the row reads as swipeable. */
export const THEME_CARD_WIDTH = 156;
const CARD_GAP = spacing.md;

/**
 * One look, drawn in its own colors and, for packs, its own drawing (in the current light/dark mode).
 * A look in a pack not yet bought carries a lock; tapping it previews it (the caller decides).
 */
export function ThemeCard({
  def,
  selected,
  locked,
  onPress,
}: {
  def: ThemeDef;
  selected: boolean;
  locked: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const { scheme } = useTheme();
  const c = resolveTheme(def, scheme).colors;
  const bold = def.shape.line > 0;
  const art = def.decor === 'art' ? PACK_THUMB[def.id as PackThemeId][scheme] : null;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${def.name}. ${def.tagline}${locked ? '. Locked: tap to preview' : ''}`}
      onPress={() => {
        if (!selected) haptic.select();
        onPress();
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
        <View style={[styles.top, art ? styles.artTop : null]}>
          {art ? (
            <View style={styles.art} accessibilityElementsHidden>
              <Image source={art} style={styles.artImage} />
            </View>
          ) : null}
          <MiniWheel def={def} scheme={scheme} />
          {selected || locked ? (
            <View
              style={[
                styles.check,
                selected
                  ? { backgroundColor: c.primary, borderColor: bold ? c.outline : c.primary }
                  : { backgroundColor: c.surface, borderColor: bold ? c.outline : c.border },
              ]}>
              <Ionicons
                name={locked ? (selected ? 'eye' : 'lock-closed') : 'checkmark'}
                size={locked ? 13 : 16}
                color={selected ? c.primaryText : c.text}
              />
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
}

/**
 * Settings › Looks: one group (the originals or a pack) as a shelf. A header with the group's name,
 * a few of its colors and `badge` (free, owned or a price), over a row of its looks that scrolls sideways.
 * Only the cards near the screen are drawn, since each one is its own Skia canvas.
 */
export function ThemeShelf({
  group,
  shown,
  locked,
  onPick,
  badge,
  inset,
}: {
  group: ThemeGroup;
  /** The look in use, or the locked one being tried on. */
  shown: ThemeId;
  locked: (def: ThemeDef) => boolean;
  onPick: (id: ThemeId) => void;
  badge: ReactNode;
  /** Left and right padding, so the first card lines up with the screen's content. */
  inset: { left: number; right: number };
}) {
  const styles = useStyles();
  const { scheme } = useTheme();
  const at = group.themes.findIndex((d) => d.id === shown);
  const step = THEME_CARD_WIDTH + CARD_GAP;
  return (
    <View style={styles.shelf}>
      <View style={[styles.header, { paddingLeft: inset.left, paddingRight: inset.right }]}>
        <Text style={styles.groupName} accessibilityRole="header" numberOfLines={1}>
          {group.name}
        </Text>
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {group.themes.slice(0, 3).map((d, i) => (
            <View
              key={d.id}
              style={[styles.dot, { backgroundColor: resolveTheme(d, scheme).colors.primary, marginLeft: i ? -4 : 0 }]}
            />
          ))}
        </View>
        <View style={styles.badge}>{badge}</View>
      </View>
      <FlatList
        horizontal
        data={group.themes}
        keyExtractor={(d) => d.id}
        showsHorizontalScrollIndicator={false}
        accessibilityRole="radiogroup"
        accessibilityLabel={group.name}
        contentContainerStyle={[styles.row, { paddingLeft: inset.left, paddingRight: inset.right }]}
        ItemSeparatorComponent={Gap}
        initialNumToRender={3}
        windowSize={2}
        maxToRenderPerBatch={2}
        // Offsets leave out the left padding on purpose: scrolling to a card then lines it up with the
        // header, the same place snapping puts it.
        getItemLayout={(_, index) => ({ length: step, offset: index * step, index })}
        // Open with the look in use in view.
        initialScrollIndex={at > 1 ? at : undefined}
        snapToInterval={step}
        snapToAlignment="start"
        decelerationRate="fast"
        renderItem={({ item }) => (
          <ThemeCard def={item} selected={item.id === shown} locked={locked(item)} onPress={() => onPick(item.id)} />
        )}
      />
    </View>
  );
}

function Gap() {
  return <View style={{ width: CARD_GAP }} />;
}

const useStyles = makeStyles((c, t) => ({
  shelf: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 32 },
  groupName: { fontSize: 17, fontWeight: '800', color: c.text, flexShrink: 1, ...plate(t, 'flex-start') },
  dots: { flexDirection: 'row' },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: c.background },
  badge: { marginLeft: 'auto' },
  // Room above and below for the cards' hard shadows, which the row would otherwise clip.
  row: { paddingVertical: spacing.xs, paddingBottom: spacing.sm },
  // The top of a pack card is a window onto the lower part of its drawing, out to the card's edges.
  artTop: {
    margin: -spacing.md,
    marginBottom: spacing.xs,
    padding: spacing.md,
    height: 84,
    alignItems: 'center',
    overflow: 'hidden',
    borderTopLeftRadius: radius.lg - 3,
    borderTopRightRadius: radius.lg - 3,
  },
  art: { position: 'absolute', left: 0, right: 0, bottom: '-42%', aspectRatio: 300 / 620 },
  artImage: { width: '100%', height: '100%' },
  cell: { width: THEME_CARD_WIDTH },
  card: { borderRadius: radius.lg, padding: spacing.md, gap: spacing.xs, minHeight: 128 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.xs },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 18, color: c.text },
  tagline: { fontSize: 13, lineHeight: 17 },
}));
