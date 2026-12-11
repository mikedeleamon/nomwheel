import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Ionicons from '@/components/Icon';
import { Button, Card, type IconName } from '@/components/ui';
import { cuisineLabel, MODES, priceLabel, SPOT_TYPES, spotEmoji } from '@/domain/catalog';
import { formatDistance, spotDistance } from '@/domain/geo';
import type { Spot } from '@/domain/types';
import { call, canCall, canDirect, canOrder, canVisit, openDirections, order, visit } from '@/lib/actions';
import { haptic } from '@/lib/haptics';
import { isNearbyId } from '@/lib/places';
import { useHere } from '@/stores/locationStore';
import { useSessionStore, useWheelSpot } from '@/stores/sessionStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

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
  };

  const onReject = () => {
    haptic.warning();
    reject();
    router.back();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.lg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.kicker, result.final && !result.only && styles.kickerFinal]}>
          {accepted ? 'Decision made' : kicker}
        </Text>
        <View style={styles.badge}>
          <Text style={styles.badgeEmoji}>{accepted ? '🎉' : spotEmoji(spot)}</Text>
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
        {surprise && !savedNew ? (
          <View style={styles.surprise}>
            <Text style={styles.surpriseText}>✨ New place from Apple Maps</Text>
            <Button title="Save to my spots" variant="secondary" icon="star" onPress={onSave} />
          </View>
        ) : null}
        {savedNew ? <Text style={styles.savedNote}>⭐ Saved to your spots as a favorite.</Text> : null}
        {accepted ? <Text style={styles.meta}>Saved to History.</Text> : null}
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
                  <Ionicons name={a.icon} size={22} color={colors.primary} />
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
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.background },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.xl },
  content: { alignItems: 'center', paddingHorizontal: spacing.xl, gap: spacing.md },
  kicker: {
    fontSize: 14,
    fontWeight: '800',
    color: c.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    textAlign: 'center',
  },
  kickerFinal: { color: c.primary },
  badge: {
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: c.primarySoft,
    borderWidth: 4,
    borderColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.lg,
  },
  badgeEmoji: { fontSize: 64 },
  name: { fontSize: 34, fontWeight: '800', color: c.text, textAlign: 'center', letterSpacing: -0.5 },
  meta: { fontSize: 16, color: c.textMuted, textAlign: 'center', lineHeight: 22 },
  notes: { alignSelf: 'stretch', marginTop: spacing.lg, gap: spacing.xs },
  notesLabel: { fontSize: 13, fontWeight: '700', color: c.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  notesText: { fontSize: 16, color: c.text, lineHeight: 22 },
  actions: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  footnote: { fontSize: 13, color: c.textMuted, textAlign: 'center' },
  wide: { alignSelf: 'stretch' },
  surprise: { alignSelf: 'stretch', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  surpriseText: { fontSize: 14, fontWeight: '700', color: c.primary },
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
  },
  actionLabel: { fontSize: 13, fontWeight: '700', color: c.text },
}));
