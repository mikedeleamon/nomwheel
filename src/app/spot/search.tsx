import Ionicons from '@/components/Icon';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, Text, View } from 'react-native';

import { Input } from '@/components/ui';
import { spotEmoji } from '@/domain/catalog';
import { formatDistance, spotDistance } from '@/domain/geo';
import type { Spot } from '@/domain/types';
import { haptic } from '@/lib/haptics';
import { nearbyPlaces, placeToInput, searchPlaces, type MapPlace } from '@/lib/places';
import { useLocationStore } from '@/stores/locationStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useSpotsStore } from '@/stores/spotsStore';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

const DEBOUNCE_MS = 350;
const NEARBY_RADIUS_M = 1500;

/** Is this Maps result already in the library? Same Maps id, or same name within ~100 m. */
function isSaved(place: MapPlace, spots: Spot[]): boolean {
  return spots.some(
    (s) =>
      (place.id && s.mapItemId === place.id) ||
      (s.name.toLowerCase() === place.name.toLowerCase() &&
        (spotDistance({ lat: place.latitude, lng: place.longitude }, s) ?? 0) < 100),
  );
}

/** Add a spot by searching Apple Maps (§3.1). Falls through to the manual form. */
export default function SpotSearchScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const units = useSettingsStore((s) => s.units);
  const spots = useSpotsStore((s) => s.spots);
  const here = useLocationStore((s) => s.here);
  const status = useLocationStore((s) => s.status);
  const canAsk = useLocationStore((s) => s.canAsk);
  const check = useLocationStore((s) => s.check);
  const locate = useLocationStore((s) => s.locate);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MapPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const requestId = useRef(0);

  // Read location without prompting: a permission alert during the sheet's opening animation
  // stops the sheet from appearing. The prompt comes from the "Show places near me" button.
  useEffect(() => {
    check();
  }, [check]);

  useEffect(() => {
    const q = query.trim();
    const id = ++requestId.current;
    const run = async () => {
      if (q.length < 2 && !here) {
        setResults([]);
        return;
      }
      setLoading(true);
      setFailed(false);
      try {
        const found = q.length >= 2 ? await searchPlaces(q, here) : await nearbyPlaces(null, here!, NEARBY_RADIUS_M);
        if (id === requestId.current) setResults(found);
      } catch {
        if (id === requestId.current) {
          setResults([]);
          setFailed(true);
        }
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    };
    const t = setTimeout(run, q.length >= 2 ? DEBOUNCE_MS : 0);
    return () => clearTimeout(t);
  }, [query, here]);

  const rows = useMemo(
    () =>
      results
        .map((p) => ({ place: p, meters: spotDistance(here, { lat: p.latitude, lng: p.longitude }), saved: isSaved(p, spots) }))
        .sort((a, b) => (query.trim().length >= 2 ? 0 : (a.meters ?? 0) - (b.meters ?? 0))),
    [results, here, spots, query],
  );

  const pick = (place: MapPlace) => {
    haptic.select();
    router.replace({ pathname: '/spot/new', params: { prefill: JSON.stringify(placeToInput(place)) } });
  };

  const manual = () =>
    router.replace({
      pathname: '/spot/new',
      params: query.trim() ? { prefill: JSON.stringify({ name: query.trim() }) } : {},
    });

  const header = (
    <View style={styles.header}>
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Search Apple Maps: “tacos”, “Joe’s Pizza”"
        autoFocus
        returnKeyType="search"
        clearButtonMode="while-editing"
        autoCorrect={false}
        accessibilityLabel="Search Apple Maps"
      />
      {status !== 'granted' && status !== 'denied' && !here ? (
        <Pressable onPress={() => locate()} style={styles.nearMe} accessibilityRole="button">
          <Ionicons name="navigate-outline" size={18} color={colors.primary} />
          <Text style={styles.link}>Show places near me</Text>
        </Pressable>
      ) : null}
      {status === 'denied' && !canAsk ? (
        <Pressable onPress={() => Linking.openSettings()} accessibilityRole="button">
          <Text style={styles.note}>
            Location is off, so results aren’t near you. <Text style={styles.link}>Turn it on in Settings</Text>
          </Text>
        </Pressable>
      ) : null}
      <View style={styles.sectionRow}>
        <Text style={styles.section}>{query.trim().length >= 2 ? 'Results' : here ? 'Near you' : ''}</Text>
        {loading ? <ActivityIndicator color={colors.primary} /> : null}
      </View>
    </View>
  );

  return (
    <FlatList
      style={styles.root}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={rows}
      keyExtractor={(r, i) => r.place.id ?? `${r.place.name}-${i}`}
      ListHeaderComponent={header}
      ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      ListEmptyComponent={
        loading ? undefined : (
          <Text style={styles.empty}>
            {failed
              ? 'Couldn’t reach Apple Maps. Check your connection, or add the spot by hand.'
              : query.trim().length >= 2
                ? 'No places found. Try another name, or add it by hand.'
                : 'Type a restaurant name or a cuisine.'}
          </Text>
        )
      }
      ListFooterComponent={
        <Pressable onPress={manual} style={styles.manual} accessibilityRole="button">
          <Ionicons name="create-outline" size={18} color={colors.primary} />
          <Text style={styles.link}>
            {query.trim() ? `Add “${query.trim()}” by hand` : 'Add by hand (home options, cuisines…)'}
          </Text>
        </Pressable>
      }
      renderItem={({ item }) => {
        const { place, meters, saved } = item;
        const input = placeToInput(place);
        return (
          <Pressable
            onPress={() => pick(place)}
            accessibilityRole="button"
            accessibilityLabel={`${place.name}${place.address ? `, ${place.address}` : ''}${meters != null ? `, ${formatDistance(meters, units)} away` : ''}${saved ? ', already saved' : ''}`}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
            <View style={styles.emojiWrap}>
              <Text style={styles.emoji}>{spotEmoji(input)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>
                {place.name}
              </Text>
              {place.address ? (
                <Text style={styles.sub} numberOfLines={1}>
                  {place.address}
                </Text>
              ) : null}
            </View>
            <View style={styles.right}>
              {meters != null ? <Text style={styles.distance}>{formatDistance(meters, units)}</Text> : null}
              {saved ? <Text style={styles.saved}>Saved</Text> : null}
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  header: { gap: spacing.md, marginBottom: spacing.sm },
  nearMe: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  note: { fontSize: 13, color: c.textMuted, lineHeight: 18 },
  link: { fontSize: 15, color: c.primary, fontWeight: '700' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 22 },
  section: { fontSize: 13, fontWeight: '700', color: c.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  empty: { fontSize: 15, color: c.textMuted, textAlign: 'center', paddingVertical: spacing.xl, lineHeight: 21 },
  manual: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    marginTop: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
  },
  emojiWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 20 },
  name: { fontSize: 16, fontWeight: '700', color: c.text },
  sub: { fontSize: 13, color: c.textMuted, marginTop: 2 },
  right: { alignItems: 'flex-end', gap: 2 },
  distance: { fontSize: 13, fontWeight: '700', color: c.textMuted },
  saved: { fontSize: 11, fontWeight: '800', color: c.success, textTransform: 'uppercase', letterSpacing: 0.4 },
}));
