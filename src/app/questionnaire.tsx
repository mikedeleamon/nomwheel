import Ionicons from '@/components/Icon';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BudgetField, CravingField, DistanceField, ModesField, SourceField } from '@/components/AnswerFields';
import { Button } from '@/components/ui';
import {
  BUILT_IN_PRESETS,
  candidates,
  VIBES,
  type QuestionnaireAnswers,
  type Vibe,
} from '@/domain/filters';
import { haptic } from '@/lib/haptics';
import { placesAvailable } from '@/lib/places';
import { useHere } from '@/stores/locationStore';
import { usePresetsStore } from '@/stores/presetsStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useSpotsStore } from '@/stores/spotsStore';
import { display, lifted, makeStyles, outlined, radius, spacing, useTheme } from '@/theme';

type StepKey = 'vibe' | 'modes' | 'prices' | 'distance' | 'craving' | 'source';

const STEPS: { key: StepKey; title: string; subtitle: string }[] = [
  { key: 'vibe', title: 'What’s the vibe?', subtitle: 'Picking one fills in the next answers. You can still change them.' },
  { key: 'modes', title: 'How are we eating?', subtitle: 'Pick any that work tonight.' },
  { key: 'prices', title: 'Budget?', subtitle: 'Spots without a price are always included.' },
  {
    key: 'distance',
    title: 'How far?',
    subtitle: 'From where you are now. Spots without an address are always included.',
  },
  { key: 'craving', title: 'Craving anything?', subtitle: 'Or rule something out. “Not pizza again.”' },
  {
    key: 'source',
    title: 'Where from?',
    subtitle: placesAvailable
      ? 'New places come from Apple Maps and show as ✨ on the wheel.'
      : 'Your favorites, or every spot you’ve saved.',
  },
];

/** What skipping a step clears. */
const SKIP: Record<StepKey, Partial<QuestionnaireAnswers>> = {
  vibe: { vibe: undefined },
  modes: { modes: undefined },
  prices: { prices: undefined },
  distance: { distance: undefined },
  craving: { include: undefined, exclude: undefined },
  source: { source: undefined },
};

/** The pre-spin questionnaire (§3.2). Every step is skippable; the match count updates live. */
export default function QuestionnaireScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const spots = useSpotsStore((s) => s.spots);
  const presets = usePresetsStore((s) => s.presets);
  const setCriteria = useSessionStore((s) => s.setCriteria);
  const here = useHere();

  // Start from the current filters, so "Edit" on the Spin tab picks up where you left off.
  const [answers, setAnswers] = useState<QuestionnaireAnswers>(() => {
    const { criteria } = useSessionStore.getState();
    if (criteria.kind === 'questionnaire') return criteria.answers;
    if (criteria.kind === 'preset') return presets.find((p) => p.id === criteria.presetId)?.answers ?? {};
    return {};
  });
  const [step, setStep] = useState(0);
  const patch = (p: Partial<QuestionnaireAnswers>) => setAnswers((a) => ({ ...a, ...p }));

  const count = useMemo(
    () => candidates(spots, { kind: 'questionnaire', answers }, presets, here).length,
    [spots, answers, presets, here],
  );
  const source = answers.source ?? 'favorites';
  const withNearby = placesAvailable && (source === 'nearby' || source === 'mix');
  const countText =
    source === 'nearby' && placesAvailable
      ? '✨ New places nearby'
      : count === 0
        ? withNearby
          ? 'New places nearby only'
          : 'No spots match yet'
        : `${count} ${count === 1 ? 'spot matches' : 'spots match'}${withNearby ? ' + new places nearby' : ''}`;

  const last = step === STEPS.length - 1;
  const current = STEPS[step];

  const finish = (final = answers) => {
    haptic.success();
    setCriteria({ kind: 'questionnaire', answers: final });
    router.back();
  };
  const next = () => (last ? finish() : setStep((s) => s + 1));
  const skip = () => {
    const skipped = { ...answers, ...SKIP[current.key] };
    setAnswers(skipped);
    if (last) finish(skipped);
    else setStep((s) => s + 1);
  };

  const pickVibe = (vibe: Vibe | undefined) => {
    haptic.select();
    if (!vibe) {
      patch({ vibe: undefined });
    } else {
      // A vibe fills in the matching preset's answers (the user's edited version if they changed it).
      const preset = presets.find((p) => p.id === vibe) ?? BUILT_IN_PRESETS.find((p) => p.id === vibe);
      const a = preset?.answers ?? {};
      patch({ vibe, modes: a.modes, prices: a.prices, distance: a.distance });
    }
    setTimeout(() => setStep(1), 250);
  };

  let body: ReactNode;
  switch (current.key) {
    case 'vibe':
      body = (
        <View style={styles.vibes}>
          {[...VIBES, { key: undefined, label: 'No preference', emoji: '🤷' }].map((v) => {
            const selected = answers.vibe === v.key;
            return (
              <Pressable
                key={v.label}
                onPress={() => pickVibe(v.key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={({ pressed }) => [styles.vibe, selected && styles.vibeSelected, pressed && { opacity: 0.8 }]}>
                <Text style={styles.vibeEmoji}>{v.emoji}</Text>
                <Text style={[styles.vibeLabel, selected && { color: colors.primaryText }]}>{v.label}</Text>
              </Pressable>
            );
          })}
        </View>
      );
      break;
    case 'modes':
      body = <ModesField answers={answers} onChange={patch} />;
      break;
    case 'prices':
      body = <BudgetField answers={answers} onChange={patch} />;
      break;
    case 'distance':
      body = <DistanceField answers={answers} onChange={patch} />;
      break;
    case 'craving':
      body = <CravingField answers={answers} onChange={patch} />;
      break;
    case 'source':
      body = <SourceField answers={answers} onChange={patch} />;
      break;
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.md }]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => (step ? setStep((s) => s - 1) : router.back())}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={step ? 'Previous question' : 'Close'}>
          <Ionicons name={step ? 'chevron-back' : 'close'} size={28} color={colors.text} />
        </Pressable>
        <View style={styles.dots} accessibilityLabel={`Question ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <View key={s.key} style={[styles.dot, i <= step && styles.dotOn]} />
          ))}
        </View>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.stepNo}>
          {step + 1} of {STEPS.length}
        </Text>
        <Text style={styles.title} accessibilityRole="header">
          {current.title}
        </Text>
        <Text style={styles.subtitle}>{current.subtitle}</Text>
        <View style={styles.body}>{body}</View>
      </ScrollView>

      <View style={styles.footer}>
        <Text style={[styles.count, count < 2 && !withNearby && { color: colors.danger }]} accessibilityLiveRegion="polite">
          {countText}
        </Text>
        <View style={styles.buttons}>
          <Button title="Skip" variant="secondary" onPress={skip} style={styles.half} />
          <Button
            title={last ? 'Build the wheel' : 'Next'}
            icon={last ? 'aperture' : 'arrow-forward'}
            onPress={next}
            style={styles.half}
          />
        </View>
        {!last ? (
          <Pressable onPress={() => finish()} hitSlop={8} accessibilityRole="button">
            <Text style={styles.done}>Build the wheel now</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  root: { flex: 1, backgroundColor: c.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 28, height: 5, borderRadius: 3, backgroundColor: c.border },
  dotOn: { backgroundColor: c.primary },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  stepNo: { fontSize: 13, fontWeight: '800', color: c.primaryInk, textTransform: 'uppercase', letterSpacing: 1 },
  title: { ...display(t, 30), color: c.text, letterSpacing: t.type.display ? 0 : -0.5, marginTop: spacing.xs },
  subtitle: { fontSize: 15, color: c.textMuted, lineHeight: 21, marginTop: spacing.xs },
  body: { marginTop: spacing.xl },
  vibes: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  vibe: {
    width: '47.5%',
    paddingVertical: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    ...outlined(t),
  },
  vibeSelected: { backgroundColor: c.primary, ...(t.shape.line > 0 ? lifted(t, 0.6) : { borderColor: c.primary }) },
  vibeEmoji: { fontSize: 32 },
  vibeLabel: { ...display(t, 16, '700'), color: c.text },
  footer: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingTop: spacing.sm },
  count: { textAlign: 'center', fontSize: 14, fontWeight: '700', color: c.textMuted },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  half: { flex: 1, paddingHorizontal: spacing.md },
  done: { textAlign: 'center', fontSize: 15, fontWeight: '700', color: c.primaryInk, paddingVertical: spacing.xs },
}));
