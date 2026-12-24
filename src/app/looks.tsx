import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Ionicons from '@/components/Icon';
import { openPurchaseSheet, PreviewBar, useEndPreviewOnLeave } from '@/components/PreviewBar';
import { ScreenArt } from '@/components/ThemeDecor';
import { ThemeShelf } from '@/components/ThemePicker';
import { Button, Card } from '@/components/ui';
import { allPacksOffer, lookUnlocked, packProductId, packUnlocked } from '@/domain/purchases';
import { useAppIconOnLeave } from '@/lib/appIcon';
import { haptic } from '@/lib/haptics';
import { usePane } from '@/lib/layout';
import { ownedLook, useDisplayPrice, useEntitlements, usePurchaseStore } from '@/stores/purchaseStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { makeStyles, outlined, plate, radius, spacing, THEME_GROUPS, useTheme, type ThemeId } from '@/theme';
import type { PackId } from '@/theme/packs';

/** On a shelf's header: free, yours, or the pack's price (which opens the purchase sheet). */
function GroupBadge({ groupId, name }: { groupId: string; name: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const e = useEntitlements();
  const pack = groupId as PackId;
  const price = useDisplayPrice(groupId === 'originals' ? null : packProductId(pack));
  if (groupId === 'originals') return <Text style={[styles.pill, styles.pillQuiet]}>Free</Text>;
  if (packUnlocked(pack, e)) {
    return (
      <View style={[styles.pill, styles.pillQuiet, styles.pillRow]}>
        <Ionicons name="checkmark" size={13} color={colors.text} />
        <Text style={styles.pillText}>Owned</Text>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Unlock ${name}, 6 looks with drawings and app icons, for ${price}`}
      hitSlop={8}
      onPress={() => openPurchaseSheet({ pack })}
      style={({ pressed }) => [styles.pill, styles.pillStrong, styles.pillRow, pressed && { opacity: 0.85 }]}>
      <Ionicons name="lock-closed" size={12} color={colors.primaryText} />
      <Text style={[styles.pillText, { color: colors.primaryText }]}>{price}</Text>
    </Pressable>
  );
}

/** Above the shelves: the all-packs offer, while there is one. */
function OfferCard() {
  const styles = useStyles();
  const e = useEntitlements();
  const offer = allPacksOffer(e);
  const price = useDisplayPrice(offer);
  return (
    <Card style={styles.card}>
      <Text style={styles.hint}>
        {e.plus
          ? 'You have All Looks: all 7 packs, and every theme pack added later. Thank you!'
          : `${e.packs.length ? `You own ${e.packs.length} of 7 packs.` : '42 more looks in 7 packs, each with its own drawings and app icon.'} Tap a look to try it on. Pay once, and Family Sharing covers your partner too.`}
      </Text>
      {offer ? (
        <Button
          title={offer === 'nomwheel.plus' ? `Get all 7 packs · ${price}` : `Complete the set · ${price}`}
          icon="sparkles"
          onPress={() => openPurchaseSheet()}
        />
      ) : null}
    </Card>
  );
}

function RestoreButton() {
  const busy = usePurchaseStore((s) => s.busy);
  const restore = async () => {
    try {
      const n = await usePurchaseStore.getState().restore();
      haptic.success();
      Alert.alert(n ? 'Purchases restored' : 'Nothing to restore', n ? 'Your looks are unlocked.' : 'This Apple Account hasn’t bought any looks yet.');
    } catch (err) {
      Alert.alert('Couldn’t restore purchases', err instanceof Error ? err.message : 'Try again in a moment.');
    }
  };
  return <Button title="Restore purchases" variant="ghost" icon="refresh" disabled={busy != null} onPress={restore} />;
}

/**
 * Settings › Looks: every look, a shelf per group (the originals, then each pack). Picking an owned
 * look uses it; picking a locked one tries it on across the app until you leave this screen.
 */
export default function LooksScreen() {
  const styles = useStyles();
  const { pad } = usePane();
  useAppIconOnLeave();
  useEndPreviewOnLeave();
  const e = useEntitlements();
  const look = useSettingsStore((s) => s.look);
  const previewing = usePurchaseStore((s) => s.preview?.look ?? null);
  const browsing = usePurchaseStore((s) => s.preview?.mode === 'browse');
  const insets = useSafeAreaInsets();
  const shown = previewing ?? ownedLook(look, e);
  const pick = (id: ThemeId) => {
    const purchases = usePurchaseStore.getState();
    if (lookUnlocked(id, e)) {
      purchases.endPreview();
      useSettingsStore.getState().set({ look: id });
    } else {
      purchases.startPreview(id);
    }
  };

  // Open on the shelf with the look in use.
  const list = useRef<FlatList<(typeof THEME_GROUPS)[number]>>(null);
  const [start] = useState(() => Math.max(0, THEME_GROUPS.findIndex((g) => g.themes.some((d) => d.id === shown))));
  useEffect(() => {
    if (start === 0) return;
    const timer = setTimeout(() => list.current?.scrollToIndex({ index: start, viewPosition: 0.2, animated: false }), 50);
    return () => clearTimeout(timer);
  }, [start]);

  return (
    <View style={styles.root}>
      <ScreenArt />
      <FlatList
        ref={list}
        data={THEME_GROUPS}
        keyExtractor={(g) => g.id}
        contentInsetAdjustmentBehavior="automatic"
        // Room at the end for the preview bar, so it never covers the last shelf.
        contentContainerStyle={[styles.content, browsing && { paddingBottom: 300 }]}
        initialNumToRender={Math.max(3, start + 2)}
        windowSize={3}
        maxToRenderPerBatch={1}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          list.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
          setTimeout(() => list.current?.scrollToIndex({ index, viewPosition: 0.2, animated: false }), 50);
        }}
        ListHeaderComponent={
          <View style={[styles.top, { paddingLeft: pad.left, paddingRight: pad.right }]}>
            <OfferCard />
          </View>
        }
        renderItem={({ item }) => (
          <ThemeShelf
            group={item}
            shown={shown}
            locked={(def) => !lookUnlocked(def.id, e)}
            onPick={pick}
            badge={<GroupBadge groupId={item.id} name={item.name} />}
            inset={pad}
          />
        )}
        ItemSeparatorComponent={ShelfGap}
        ListFooterComponent={
          <View style={[styles.footer, { paddingLeft: pad.left, paddingRight: pad.right }]}>
            {Platform.OS === 'ios' ? (
              <Text style={styles.note}>The app icon switches to match when you leave this screen.</Text>
            ) : null}
            <RestoreButton />
          </View>
        }
      />
      {/* Floats over the list, so it shows on whichever shelf the look you tapped is on, and tapping
          a look doesn't push the shelves around. */}
      <View pointerEvents="box-none" style={[styles.bar, { bottom: insets.bottom }]}>
        <PreviewBar />
      </View>
    </View>
  );
}

function ShelfGap() {
  return <View style={{ height: spacing.lg }} />;
}

const useStyles = makeStyles((c, t) => ({
  root: { flex: 1, backgroundColor: c.background },
  content: { paddingTop: spacing.md, paddingBottom: spacing.xxl },
  bar: { position: 'absolute', left: 0, right: 0 },
  top: { marginBottom: spacing.lg },
  card: { gap: spacing.md },
  hint: { fontSize: 13, color: c.textMuted, lineHeight: 18 },
  footer: { marginTop: spacing.xl, gap: spacing.sm },
  note: { fontSize: 13, color: c.textMuted, lineHeight: 18, ...plate(t, 'flex-start') },
  pill: { paddingHorizontal: spacing.sm + 2, paddingVertical: 4, borderRadius: radius.pill, overflow: 'hidden' },
  pillRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pillQuiet: { backgroundColor: c.surface, ...outlined(t), fontSize: 12, fontWeight: '700', color: c.text },
  pillStrong: { backgroundColor: c.primary },
  pillText: { fontSize: 12, fontWeight: '700', color: c.text },
}));
