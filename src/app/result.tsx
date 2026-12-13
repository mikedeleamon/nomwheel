import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Confetti } from '@/components/Confetti';
import Ionicons from '@/components/Icon';
import { MapPreview } from '@/components/MapPreview';
import { ResultBackdrop, Starburst } from '@/components/ThemeDecor';
import { Button, Card, type IconName } from '@/components/ui';
import { cuisineLabel, MODES, priceLabel, SPOT_TYPES, spotEmoji } from '@/domain/catalog';
import { formatDistance, spotDistance } from '@/domain/geo';
import type { Spot } from '@/domain/types';
import { call, canCall, canDirect, canOrder, canVisit, openDirections, order, visit } from '@/lib/actions';
import { haptic } from '@/lib/haptics';
import { isNearbyId } from '@/lib/places';
import * as Store from '../../modules/nomwheel-store';
import { useHistoryStore } from '@/stores/historyStore';
import { useHere } from '@/stores/locationStore';
import { getEntitlements, usePurchaseStore } from '@/stores/purchaseStore';
import { useSessionStore, useWheelSpot } from '@/stores/sessionStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { display, lifted, makeStyles, outlined, plate, radius, spacing, useTheme } from '@/theme';

/** The reveal after a spin: accept it, or reject it and spin again (unless it was the Final Spin). */
export default function ResultScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // Snapshot the result: accepting clears it from the store while this screen is still showing.
  const [result] = useState(() => useSessionStore.getState().result);
  // Saving a ✨ place gives it a library id; follow it.
  const [spotId, setSpotId] = useState(result?.spotId);
  const live = useWheelSpot(spotId);
  // Keep showing the spot after "Let's go" clears tonight's ✨ places.
  const [snapshot, setSnapshot] = useState<Spot | undefined>(live);
  const spot = live ?? snapshot;
  const reject = useSessionStore((s) => s.reject);
  const accept = useSessionStore((s) => s.accept);
  const saveExtra = useSessionStore((s) => s.saveExtra);
  const [accepted, setAccepted] = useState(false);
  const [savedNew, setSavedNew] = useState(false);
  const here = useHere();
  const units = useSettingsStore((s) => s.units);
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const badgeRef = useRef<ComponentRef<typeof View>>(null);
  const [burst, setBurst] = useState<{ x: number; y: number } | null>(null);
  const [offerLooks, setOfferLooks] = useState(false);

  const name = spot?.name;
  useEffect(() => {
    if (name) AccessibilityInfo.announceForAccessibility(`The wheel picked ${name}`);
  }, [name]);

  if (!result || !spot) {
    return (
      <View style={[styles.root, styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.name}>Nothing picked yet</Text>
        <Button title="Back to the wheel" onPress={() => router.back()} style={styles.wide} />
      </View>
    );
  }

  const canReject = !result.final && !result.only;
  const surprise = isNearbyId(spot.id);
  const meters = spot.type === 'place' ? spotDistance(here, spot) : undefined;
  type Action = { key: string; label: string; icon: IconName; onPress: () => void };
  const actions: Action[] = [];
  if (canDirect(spot))
    actions.push({
      key: 'directions',
      label: spot.type === 'cuisine' ? 'Find one' : 'Directions',
      icon: 'navigate',
      onPress: () => void openDirections(spot),
    });
  if (canCall(spot)) actions.push({ key: 'call', label: 'Call', icon: 'call', onPress: () => call(spot) });
  if (canVisit(spot)) actions.push({ key: 'web', label: 'Website', icon: 'globe-outline', onPress: () => visit(spot) });
  if (canOrder(spot)) actions.push({ key: 'order', label: 'Order', icon: 'bag-handle', onPress: () => order(spot) });

  const onSave = () => {
    const saved = saveExtra(spot.id);
    if (!saved) return;
    haptic.success();
    setSpotId(saved.id);
    setSavedNew(true);
  };
  const kicker = result.only
    ? 'Only one on the wheel. Easy call!'
    : result.final
      ? '🔒 Final spin. No take-backs.'
      : 'The wheel has spoken';
  const showMap = spot.type === 'place' && spot.lat != null && spot.lng != null;
  // Without a map, a bigger badge and a line of encouragement fill the space.
  const nudge =
    spot.type === 'home'
      ? 'A night in. Get comfy.'
      : spot.type === 'cuisine'
        ? `Any good ${spot.cuisines.map(cuisineLabel).join(' or ') || spot.name} place will do.`
        : undefined;
  const meta = [
    SPOT_TYPES.find((t) => t.key === spot.type)?.label,
    spot.cuisines.map(cuisineLabel).join(', ') || undefined,
    spot.price ? priceLabel(spot.price) : undefined,
    spot.modes.map((m) => MODES.find((x) => x.key === m)?.label).join(' · ') || undefined,
  ].filter(Boolean);

  const onAccept = () => {
    haptic.success();
    setSnapshot(spot);
    accept();
    setAccepted(true);
    // Once, after the fifth decision: a single, dismissable mention of the looks. Never mid-preview.
    const purchases = usePurchaseStore.getState();
    if (
      Store.isAvailable &&
      !purchases.nudged &&
      !purchases.preview &&
      !getEntitlements().plus &&
      useHistoryStore.getState().entries.length >= 5
    ) {
      purchases.set({ nudged: true });
      setOfferLooks(true);
    }
    // Confetti from behind the badge (skipped with Reduce Motion).
    const root = rootRef.current;
    if (!reduceMotion && root) {
      badgeRef.current?.measureLayout(root, (x, y, w, h) => setBurst({ x: x + w / 2, y: y + h / 2 }));
    }
  };

  const onReject = () => {
    haptic.warning();
    reject();
    router.back();
  };

  return (
    <View
      ref={rootRef}
      style={[styles.root, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.lg }]}>
      <ResultBackdrop />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.kicker, result.final && !result.only && styles.kickerFinal]}>
          {accepted ? 'Decision made' : kicker}
        </Text>
        <View style={styles.badgeWrap}>
          <Starburst size={(showMap ? 132 : 168) + 64} />
          <View ref={badgeRef} style={[styles.badge, !showMap && styles.badgeLarge]}>
            <Text style={[styles.badgeEmoji, !showMap && styles.badgeEmojiLarge]}>{accepted ? '🎉' : spotEmoji(spot)}</Text>
          </View>
        </View>
        <Text style={styles.name} accessibilityRole="header">
          {accepted ? `Enjoy ${spot.name}!` : spot.name}
        </Text>
        {!accepted && meta.length ? <Text style={styles.meta}>{meta.join('  ·  ')}</Text> : null}
        {spot.address || meters != null ? (
          <Text style={styles.meta}>
            {[meters != null ? `${formatDistance(meters, units)} away` : null, spot.address].filter(Boolean).join('  ·  ')}
          </Text>
        ) : null}
        {showMap ? (
          <View style={styles.map}>
            <MapPreview
              latitude={spot.lat!}
              longitude={spot.lng!}
              label={spot.name}
              onPress={() => void openDirections(spot)}
            />
          </View>
        ) : nudge && !accepted ? (
          <Text style={styles.nudge}>{nudge}</Text>
        ) : null}
        {surprise && !savedNew ? (
          <View style={styles.surprise}>
            <Text style={styles.surpriseText}>✨ New place from Apple Maps</Text>
            <Button title="Save to my spots" variant="secondary" icon="star" onPress={onSave} />
          </View>
        ) : null}
        {savedNew ? <Text style={styles.savedNote}>⭐ Saved to your spots as a favorite.</Text> : null}
        {accepted ? <Text style={styles.meta}>Saved to History.</Text> : null}
        {offerLooks ? (
          <Card style={styles.notes}>
            <Text style={styles.notesText}>Five dinners decided. Make Nomwheel yours: new looks from $0.99.</Text>
            <View style={styles.offerRow}>
              <Button title="See looks" variant="secondary" icon="sparkles" onPress={() => router.push('/plus')} style={{ flex: 1 }} />
              <Button title="Not now" variant="ghost" onPress={() => setOfferLooks(false)} />
            </View>
          </Card>
        ) : null}
        {!accepted && spot.notes ? (
          <Card style={styles.notes}>
            <Text style={styles.notesLabel}>Notes</Text>
            <Text style={styles.notesText}>{spot.notes}</Text>
          </Card>
        ) : null}
      </ScrollView>

      <View style={styles.actions}>
        {actions.length ? (
          <View style={styles.actionRow}>
            {actions.map((a) => (
              <Pressable
                key={a.key}
                onPress={() => {
                  haptic.select();
                  a.onPress();
                }}
                accessibilityRole="button"
                accessibilityLabel={`${a.label}, ${spot.name}`}
                style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
                <View style={styles.actionIcon}>
                  <Ionicons name={a.icon} size={22} color={colors.primaryInk} />
                </View>
                <Text style={styles.actionLabel}>{a.label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {accepted ? (
          <Button title="Done" onPress={() => router.back()} />
        ) : (
          <>
            <Button title="Let’s go" icon="checkmark-circle" onPress={onAccept} />
            {canReject ? (
              <Button title="Nah, spin again" variant="secondary" icon="close-circle" onPress={onReject} />
            ) : null}
          </>
        )}
        {!accepted && canReject ? (
          <Text style={styles.footnote}>
            {surprise
              ? 'Rejecting halves this slice for tonight.'
              : 'Rejecting halves this slice for tonight and makes it a little rarer in future.'}
          </Text>
        ) : null}
      </View>
      {burst ? <Confetti origin={burst} colors={colors.logo ?? colors.wheel} /> : null}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  offerRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, alignItems: 'center' },
  root: { flex: 1, backgroundColor: c.background },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.xl },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.xl, gap: spacing.md },
  kicker: {
    fontSize: 14,
    fontWeight: '800',
    color: c.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    textAlign: 'center',
  },
  kickerFinal: { color: c.primaryInk },
  badgeWrap: { alignItems: 'center', justifyContent: 'center', marginVertical: spacing.lg },
  badge: {
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: t.shape.line > 0 ? c.surface : c.primarySoft,
    borderWidth: Math.max(4, t.shape.line + 1),
    borderColor: t.shape.line > 0 ? c.outline : c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...lifted(t, 1.4),
  },
  badgeEmoji: { fontSize: 64 },
  badgeLarge: { width: 168, height: 168, borderRadius: 84 },
  badgeEmojiLarge: { fontSize: 84 },
  map: { marginTop: spacing.md },
  nudge: { fontSize: 17, fontWeight: '600', color: c.text, textAlign: 'center', marginTop: spacing.sm },
  name: { ...display(t, 34), color: c.text, textAlign: 'center', letterSpacing: t.type.display ? 0 : -0.5 },
  meta: { fontSize: 16, color: c.textMuted, textAlign: 'center', lineHeight: 22 },
  notes: { alignSelf: 'stretch', marginTop: spacing.lg, gap: spacing.xs },
  notesLabel: { fontSize: 13, fontWeight: '700', color: c.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  notesText: { fontSize: 16, color: c.text, lineHeight: 22 },
  actions: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  footnote: { fontSize: 13, color: c.textMuted, textAlign: 'center', ...plate(t) },
  wide: { alignSelf: 'stretch' },
  surprise: { alignSelf: 'stretch', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  surpriseText: { fontSize: 14, fontWeight: '700', color: c.primaryInk },
  savedNote: { fontSize: 15, fontWeight: '700', color: c.success, textAlign: 'center' },
  actionRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.lg, marginBottom: spacing.md },
  action: { alignItems: 'center', gap: spacing.xs, minWidth: 64 },
  actionIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    ...(t.shape.line > 0 ? outlined(t) : null),
  },
  actionLabel: { fontSize: 13, fontWeight: '700', color: c.text },
}));
