// The purchase sheet: All Looks (or "complete the set") first, then each pack. Opened from Settings, after a
// preview spin, or from the one-time card after a few decisions. Never before or during a spin.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Ionicons from '@/components/Icon';
import { MiniWheel } from '@/components/ThemePicker';
import { Button } from '@/components/ui';
import { allPacksOffer, COMPLETE_ONE, COMPLETE_TWO, lookUnlocked, packOfLook, packProductId, packUnlocked, PLUS } from '@/domain/purchases';
import { haptic } from '@/lib/haptics';
import { PRIVACY_URL } from '@/lib/links';
import { useDisplayPrice, useEntitlements, usePurchaseStore } from '@/stores/purchaseStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { display, lifted, makeStyles, outlined, radius, spacing, THEME_GROUPS, themeById, useTheme, type ThemeId } from '@/theme';
import type { PackId } from '@/theme/packs';

const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const allPacks = new Set([PLUS, COMPLETE_ONE, COMPLETE_TWO]);
const PACK_GROUPS = THEME_GROUPS.filter((g) => g.id !== 'originals');

/** "Save 57%": All Looks against buying every pack, from the store's own prices. */
function usePlusSaving(): string | null {
  const products = usePurchaseStore((s) => s.products);
  const plus = products[PLUS]?.price ?? 2.99;
  const packs = PACK_GROUPS.reduce((sum, g) => sum + (products[packProductId(g.id as PackId)]?.price ?? 0.99), 0);
  const pct = Math.round((1 - plus / packs) * 100);
  return pct >= 10 ? `Save ${pct}%` : null;
}

export default function PurchaseSheet() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { scheme, colors } = useTheme();
  const params = useLocalSearchParams<{ look?: ThemeId; pack?: PackId }>();
  const focusPack = params.pack ?? (params.look ? packOfLook(params.look) : undefined);
  const e = useEntitlements();
  const offer = allPacksOffer(e);
  const offerPrice = useDisplayPrice(offer);
  const saving = usePlusSaving();
  const status = usePurchaseStore((s) => s.status);
  const busy = usePurchaseStore((s) => s.busy);
  const simulated = __DEV__ && status === 'unavailable';
  const canBuy = status === 'ready' || simulated;
  const [justBought, setJustBought] = useState<string | null>(null);

  // A preview that led here keeps the app in that look; it ends with the sheet.
  useEffect(
    () => () => {
      const purchases = usePurchaseStore.getState();
      if (purchases.preview?.mode === 'browse') purchases.updatePreview({ hold: false });
    },
    [],
  );

  const buy = async (id: string) => {
    try {
      const outcome = await usePurchaseStore.getState().buy(id);
      if (outcome === 'pending') {
        Alert.alert('Waiting for approval', 'The purchase will finish once it’s approved. Your looks unlock then.');
        return;
      }
      if (outcome !== 'purchased') return;
      haptic.success();
      setJustBought(id);
      // Bought the look being previewed (or its pack, or everything): wear it.
      const look = params.look ?? usePurchaseStore.getState().preview?.look;
      const lookPack = look ? packOfLook(look) : undefined;
      if (look && lookPack && (id === packProductId(lookPack) || allPacks.has(id))) useSettingsStore.getState().set({ look });
      usePurchaseStore.getState().endPreview();
    } catch (err) {
      Alert.alert('Purchase didn’t go through', err instanceof Error ? err.message : 'Try again in a moment.');
    }
  };

  const restore = async () => {
    try {
      const n = await usePurchaseStore.getState().restore();
      Alert.alert(n ? 'Purchases restored' : 'Nothing to restore', n ? 'Your looks are unlocked.' : 'This Apple Account hasn’t bought any looks yet.');
    } catch (err) {
      Alert.alert('Couldn’t restore purchases', err instanceof Error ? err.message : 'Try again in a moment.');
    }
  };

  const packs = [...PACK_GROUPS].sort((a, b) => Number(b.id === focusPack) - Number(a.id === focusPack));
  const focusName = params.look && !lookUnlocked(params.look, e) ? themeById(params.look).name : null;
  const title = e.plus ? 'Every look is yours' : focusName ? `Keep ${focusName}?` : 'Make it yours';

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <Text style={styles.sub}>
              {e.plus
                ? 'You have All Looks: all 7 packs, and every theme pack added later.'
                : 'Pay once. Your partner gets it too with Family Sharing.'}
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={() => router.back()} style={styles.close}>
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
        </View>

        {offer ? (
          <View style={[styles.card, styles.plus]}>
            <View style={styles.cardTop}>
              <Text style={styles.cardTitle}>{offer === PLUS ? 'All Looks · 7 packs' : 'Complete the set'}</Text>
              {offer === PLUS && saving ? <Text style={styles.badge}>{saving}</Text> : null}
            </View>
            <Text style={styles.cardHint}>
              {offer === PLUS
                ? '42 looks with drawings and app icons, and every theme pack added later.'
                : `You own ${e.packs.length} ${e.packs.length === 1 ? 'pack' : 'packs'}. Get the rest, and every theme pack added later.`}
            </Text>
            <View style={styles.wheels}>
              {PACK_GROUPS.map((g) => (
                <View key={g.id} style={!packUnlocked(g.id as PackId, e) || offer === PLUS ? null : styles.dim}>
                  <MiniWheel def={g.themes[0]} scheme={scheme} size={36} />
                </View>
              ))}
            </View>
            <Button
              title={busy === offer ? 'One moment…' : `${offer === PLUS ? 'Get All Looks' : 'Complete the set'} · ${offerPrice} once`}
              disabled={!canBuy || busy != null}
              onPress={() => buy(offer)}
            />
          </View>
        ) : null}

        {packs.map((g) => {
          const pack = g.id as PackId;
          return (
            <PackRow
              key={pack}
              pack={pack}
              name={g.name}
              themes={g.themes.slice(0, 3)}
              owned={packUnlocked(pack, e)}
              focused={pack === focusPack}
              disabled={!canBuy || busy != null}
              busy={busy === packProductId(pack)}
              justBought={justBought === packProductId(pack)}
              onBuy={() => buy(packProductId(pack))}
            />
          );
        })}

        <Text style={styles.note}>Each look changes your app icon too. Nothing is locked that helps you decide dinner.</Text>
        {status === 'unavailable' ? (
          <Text style={styles.note}>
            {simulated
              ? 'Development build without App Store products: purchases are simulated on this phone.'
              : 'The App Store isn’t reachable right now. Try again in a moment.'}
          </Text>
        ) : null}

        <View style={styles.foot}>
          <Text style={styles.link} accessibilityRole="button" onPress={busy ? undefined : restore}>
            Restore purchases
          </Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.link} accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)}>
            Terms
          </Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.link} accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)}>
            Privacy
          </Text>
        </View>
        {simulated ? (
          <Button
            title="Reset simulated purchases"
            variant="ghost"
            onPress={() => usePurchaseStore.getState().set({ simulated: [] })}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

function PackRow({
  pack,
  name,
  themes,
  owned,
  focused,
  disabled,
  busy,
  justBought,
  onBuy,
}: {
  pack: PackId;
  name: string;
  themes: (typeof THEME_GROUPS)[number]['themes'];
  owned: boolean;
  focused: boolean;
  disabled: boolean;
  busy: boolean;
  justBought: boolean;
  onBuy: () => void;
}) {
  const styles = useStyles();
  const { scheme, colors } = useTheme();
  const price = useDisplayPrice(packProductId(pack));
  return (
    <View style={[styles.card, styles.pack, focused && !owned && styles.focused]}>
      <View style={styles.packWheels}>
        {themes.map((t) => (
          <MiniWheel key={t.id} def={t} scheme={scheme} size={28} />
        ))}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.packName}>{name}</Text>
        <Text style={styles.cardHint}>{justBought ? 'Unlocked. Enjoy!' : '6 looks'}</Text>
      </View>
      {owned ? (
        <View style={styles.owned} accessibilityLabel={`${name}: owned`}>
          <Ionicons name="checkmark-circle" size={18} color={colors.success} />
          <Text style={styles.ownedText}>Owned</Text>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Buy ${name} for ${price}`}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => {
            haptic.light();
            onBuy();
          }}
          style={({ pressed }) => [styles.price, disabled && { opacity: 0.45 }, pressed && { opacity: 0.7 }]}>
          <Text style={styles.priceText}>{busy ? '…' : price}</Text>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  root: { flex: 1, backgroundColor: c.background },
  content: { padding: spacing.lg, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, marginBottom: spacing.xs },
  title: { ...display(t, 28), color: c.text },
  sub: { fontSize: 15, lineHeight: 20, color: c.textMuted, marginTop: spacing.xs },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surfaceAlt,
  },
  card: { backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.md, ...outlined(t), ...lifted(t, 0.7) },
  plus: { backgroundColor: c.primarySoft, gap: spacing.sm, padding: spacing.lg },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  cardTitle: { ...display(t, 19), color: c.text, flexShrink: 1 },
  cardHint: { fontSize: 13, lineHeight: 18, color: c.textMuted },
  badge: {
    fontSize: 13,
    fontWeight: '800',
    color: c.primaryText,
    backgroundColor: c.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  wheels: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: spacing.xs },
  dim: { opacity: 0.35 },
  pack: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  focused: { borderColor: c.primary, borderWidth: Math.max(2, t.shape.line + 1) },
  packWheels: { flexDirection: 'row', gap: 3 },
  packName: { fontSize: 16, fontWeight: '800', color: c.text },
  price: {
    minWidth: 72,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.primary,
    ...(t.shape.line > 0 ? { borderWidth: t.shape.line, borderColor: c.outline } : null),
  },
  priceText: { fontSize: 15, fontWeight: '800', color: c.primaryText },
  owned: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ownedText: { fontSize: 14, fontWeight: '700', color: c.textMuted },
  note: { fontSize: 13, lineHeight: 18, color: c.textMuted, textAlign: 'center' },
  foot: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  link: { fontSize: 14, fontWeight: '700', color: c.primaryInk, paddingVertical: spacing.sm },
  dot: { color: c.textMuted },
}));
