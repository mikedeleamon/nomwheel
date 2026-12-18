// Inputs for questionnaire answers. Shared by the questionnaire steps and the preset editor.
import Ionicons from '@/components/Icon';
import { useMemo } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { Button, Chip, ChipRow } from '@/components/ui';
import { CUISINES, cuisineLabel, priceLabel, PRICES, spotEmoji } from '@/domain/catalog';
import {
  categoriesWithCounts,
  DISTANCES,
  HOME_CATEGORY,
  type QuestionnaireAnswers,
  type Source,
} from '@/domain/filters';
import { distanceLabel } from '@/domain/geo';
import { placesAvailable } from '@/lib/places';
import { useLocationOff, useLocationStore } from '@/stores/locationStore';
import { useSettingsStore } from '@/stores/settingsStore';
import type { Mode, Price } from '@/domain/types';
import { haptic } from '@/lib/haptics';
import { useSpotsStore } from '@/stores/spotsStore';
import { makeStyles, outlined, radius, spacing, useTheme } from '@/theme';

type Patch = (patch: Partial<QuestionnaireAnswers>) => void;

const EAT_MODES: { key: Mode; label: string; emoji: string }[] = [
  { key: 'dineIn', label: 'Dine-in', emoji: '🍽️' },
  { key: 'takeout', label: 'Takeout', emoji: '🥡' },
  { key: 'delivery', label: 'Delivery', emoji: '🛵' },
  { key: 'home', label: 'Cook at home', emoji: '🏠' },
];

function toggle<T>(list: T[] | undefined, item: T): T[] | undefined {
  const next = list?.includes(item) ? list.filter((x) => x !== item) : [...(list ?? []), item];
  return next.length ? next : undefined;
}

export function ModesField({ answers, onChange }: { answers: QuestionnaireAnswers; onChange: Patch }) {
  return (
    <ChipRow>
      <Chip label="Any" selected={!answers.modes} onPress={() => onChange({ modes: undefined })} />
      {EAT_MODES.map((m) => (
        <Chip
          key={m.key}
          label={m.label}
          emoji={m.emoji}
          selected={!!answers.modes?.includes(m.key)}
          onPress={() => onChange({ modes: toggle(answers.modes, m.key) })}
        />
      ))}
    </ChipRow>
  );
}

export function BudgetField({ answers, onChange }: { answers: QuestionnaireAnswers; onChange: Patch }) {
  return (
    <ChipRow>
      <Chip label="Whatever" selected={!answers.prices} onPress={() => onChange({ prices: undefined })} />
      {PRICES.map((p: Price) => (
        <Chip
          key={p}
          label={priceLabel(p)}
          selected={!!answers.prices?.includes(p)}
          onPress={() => onChange({ prices: toggle(answers.prices, p)?.sort() })}
        />
      ))}
    </ChipRow>
  );
}

/** How far? "Worth the trip" is the same as no answer. */
export function DistanceField({ answers, onChange }: { answers: QuestionnaireAnswers; onChange: Patch }) {
  const styles = useStyles();
  const units = useSettingsStore((s) => s.units);
  const locationOff = useLocationOff();
  const canAsk = useLocationStore((s) => s.canAsk);
  const loading = useLocationStore((s) => s.loading);
  const locate = useLocationStore((s) => s.locate);
  const value = answers.distance ?? 'any';
  return (
    <View style={{ gap: spacing.md }}>
      <ChipRow>
        {DISTANCES.map((d) => (
          <Chip
            key={d}
            label={distanceLabel(d, units)}
            emoji={d === 'walk' ? '🚶' : d === 'short' ? '🚗' : '🗺️'}
            selected={value === d}
            onPress={() => onChange({ distance: d === 'any' ? undefined : d })}
          />
        ))}
      </ChipRow>
      {/* Without a position nothing is "too far", so say so rather than let the answer look like it works. */}
      {locationOff && value !== 'any' ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.hint}>Location is off, so this can’t rule any spot out yet.</Text>
          <Button
            title={canAsk ? (loading ? 'Waiting for permission…' : 'Allow location') : 'Open Settings'}
            variant="secondary"
            icon={canAsk ? 'navigate-outline' : 'settings-outline'}
            disabled={loading}
            onPress={() => (canAsk ? locate() : Linking.openSettings())}
          />
        </View>
      ) : null}
    </View>
  );
}

const SOURCES: { key: Source; label: string; emoji: string; nearby?: boolean }[] = [
  { key: 'favorites', label: 'Our favorites', emoji: '⭐' },
  { key: 'all', label: 'All saved spots', emoji: '📚' },
  { key: 'nearby', label: 'New places nearby', emoji: '✨', nearby: true },
  { key: 'mix', label: 'Mix', emoji: '🔀', nearby: true },
];

export function SourceField({ answers, onChange }: { answers: QuestionnaireAnswers; onChange: Patch }) {
  const value = answers.source ?? 'favorites';
  return (
    <ChipRow>
      {SOURCES.filter((s) => placesAvailable || !s.nearby).map((s) => (
        <Chip
          key={s.key}
          label={s.label}
          emoji={s.emoji}
          selected={value === s.key}
          onPress={() => onChange({ source: s.key === 'favorites' ? undefined : s.key })}
        />
      ))}
    </ChipRow>
  );
}

/**
 * Craving: each cuisine in the library cycles through neutral → craving (✓) → not tonight (✕).
 */
export function CravingField({ answers, onChange }: { answers: QuestionnaireAnswers; onChange: Patch }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const spots = useSpotsStore((s) => s.spots);
  // Your cuisines first. With Maps, every cuisine: new places nearby can fill a craving you haven't saved.
  const cuisines = useMemo(() => {
    const mine = categoriesWithCounts(spots)
      .filter((c) => c.category !== HOME_CATEGORY)
      .map((c) => c.category);
    const rest = placesAvailable ? CUISINES.map((c) => c.key).filter((k) => !mine.includes(k)) : [];
    return [...mine, ...rest].map((category) => ({ category }));
  }, [spots]);

  if (!cuisines.length) {
    return <Text style={styles.hint}>None of your spots have a cuisine yet. Add cuisines to spots to use this.</Text>;
  }

  const cycle = (c: string) => {
    haptic.select();
    const inc = answers.include?.includes(c);
    const exc = answers.exclude?.includes(c);
    const without = (xs?: string[]) => {
      const next = xs?.filter((x) => x !== c);
      return next?.length ? next : undefined;
    };
    if (!inc && !exc) onChange({ include: [...(answers.include ?? []), c], exclude: without(answers.exclude) });
    else if (inc) onChange({ include: without(answers.include), exclude: [...(answers.exclude ?? []), c] });
    else onChange({ exclude: without(answers.exclude) });
  };

  return (
    <View style={{ gap: spacing.md }}>
      <Text style={styles.hint}>Tap once to crave it, twice to rule it out.</Text>
      <View style={styles.wrap}>
        {cuisines.map(({ category }) => {
          const inc = !!answers.include?.includes(category);
          const exc = !!answers.exclude?.includes(category);
          const state = inc ? 'craving' : exc ? 'not tonight' : 'no preference';
          return (
            <Pressable
              key={category}
              onPress={() => cycle(category)}
              accessibilityRole="button"
              accessibilityLabel={`${cuisineLabel(category)}, ${state}`}
              accessibilityHint="Cycles between craving, not tonight, and no preference"
              style={({ pressed }) => [
                styles.tri,
                inc && { backgroundColor: colors.success, borderColor: colors.success },
                exc && { backgroundColor: colors.surfaceAlt, borderColor: colors.danger },
                pressed && { opacity: 0.8 },
              ]}>
              {inc || exc ? (
                <Ionicons name={inc ? 'checkmark' : 'close'} size={16} color={inc ? '#fff' : colors.danger} />
              ) : null}
              <Text
                style={[
                  styles.triText,
                  inc && { color: '#fff' },
                  exc && { color: colors.danger, textDecorationLine: 'line-through' },
                ]}>
                {spotEmoji({ type: 'cuisine', cuisines: [category] })} {cuisineLabel(category)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  hint: { fontSize: 14, color: c.textMuted, lineHeight: 20 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tri: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: c.surface,
    ...outlined(t),
  },
  triText: { fontSize: 14, fontWeight: '600', color: c.text },
}));
