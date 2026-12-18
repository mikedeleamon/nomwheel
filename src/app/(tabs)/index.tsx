import { AddSpotButton } from '@/components/AddSpotButton';
import { useTabBarClearance } from '@/components/TabBar';
import Ionicons from '@/components/Icon';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Alert, Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Logo } from '@/components/Logo';
import { ModeBar, type SpinMode } from '@/components/ModeBar';
import { SpinPreviewBar, usePreviewSpin } from '@/components/PreviewBar';
import { ScreenTitle } from '@/components/Screen';
import { Button, Card, Chip, SectionTitle } from '@/components/ui';
import { ScreenArt, Tape } from '@/components/ThemeDecor';
import { SETTLE_MS, sliceColors, Wheel, type SpinFeel, type WheelHandle } from '@/components/Wheel';
import { STARTER_HOME_SPOTS, spotEmoji } from '@/domain/catalog';
import {
  answersFor,
  answersSummary,
  candidates,
  categoriesLabel,
  criteriaLabel,
  loosenings,
  nearbyPlan,
  type SpinCriteria,
} from '@/domain/filters';
import { landingAngle, layoutSegments, pickWinner, planSpin, settleDegrees } from '@/domain/wheel';
import { haptic } from '@/lib/haptics';
import {
  FoldPanes,
  useAdaptiveLayout,
  useFoldableDisplay,
  usePanePadding,
  WHEEL_MAX_EXPANDED,
} from '@/lib/layout';
import { retryNearby, useNearbyExtras } from '@/lib/nearby';
import { ADD_SPOT_ROUTE, isNearbyId, placesAvailable } from '@/lib/places';
import { sfx } from '@/lib/sound';
import { useHere, useLocationOff, useLocationStore } from '@/stores/locationStore';
import { usePresetsStore } from '@/stores/presetsStore';
import { usePurchaseStore } from '@/stores/purchaseStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useSpotsStore } from '@/stores/spotsStore';
import { display, makeStyles, outlined, overArt, plate, radius, spacing, useTheme } from '@/theme';

/** Widget / Siri spins: a beat to see the wheel before it goes. */
const AUTO_SPIN_DELAY_MS = 700;
/** Pause between the wheel stopping and the result appearing: the winning slice is spotlit meanwhile. */
const REVEAL_DELAY_MS = 950;
/** Clear the spotlight once the result sheet covers the wheel. */
const CLEAR_REVEAL_MS = 700;
const MIN_TICK_HAPTIC_GAP_MS = 60;
/** How long "Give it a real flick" stays up after a weak release. */
const WEAK_FLICK_HINT_MS = 2500;
/** Wheel speed (deg/s) at which ticks reach full strength. */
const FULL_TICK_SPEED = 1200;
/** Slack after a spin's planned end before the result shows anyway. */
const SPIN_GRACE_MS = 400;

export default function SpinScreen() {
  const styles = useStyles();
  usePreviewSpin();
  const tabClearance = useTabBarClearance();
  const { colors } = useTheme();
  const layout = useAdaptiveLayout();
  const foldable = useFoldableDisplay();
  const reduceMotion = useReducedMotion();
  const spinLength = useSettingsStore((s) => s.spinLength);
  const surprise = useSettingsStore((s) => s.surprise);
  const setSettings = useSettingsStore((s) => s.set);
  const here = useHere();
  const locationOff = useLocationOff();
  const locationStatus = useLocationStore((s) => s.status);
  const canAskLocation = useLocationStore((s) => s.canAsk);

  const spots = useSpotsStore((s) => s.spots);
  const addSpots = useSpotsStore((s) => s.addSpots);
  const presets = usePresetsStore((s) => s.presets);

  const criteria = useSessionStore((s) => s.criteria);
  const excluded = useSessionStore((s) => s.excluded);
  const session = useSessionStore((s) => s.session);
  const setCriteria = useSessionStore((s) => s.setCriteria);
  const toggleExcluded = useSessionStore((s) => s.toggleExcluded);
  const sync = useSessionStore((s) => s.sync);
  const reset = useSessionStore((s) => s.reset);
  const setResult = useSessionStore((s) => s.setResult);
  const extras = useSessionStore((s) => s.extras);
  const nearbyStatus = useSessionStore((s) => s.nearbyStatus);
  const savedTonight = useSessionStore((s) => s.savedTonight);
  const autoSpin = useSessionStore((s) => s.autoSpin);
  const setAutoSpin = useSessionStore((s) => s.setAutoSpin);

  // What can go on the wheel: matching saved spots plus any ✨ new places from Maps.
  const saved = useMemo(() => candidates(spots, criteria, presets, here), [spots, criteria, presets, here]);
  const planned = saved.filter((sp) => !savedTonight.includes(sp.id));
  const savedCount = planned.length;
  const savedCuisines = [...new Set(planned.flatMap((sp) => sp.cuisines))].sort().join(',');
  const plan = useMemo(
    () =>
      placesAvailable
        ? nearbyPlan(criteria, presets, { surprise, saved: savedCount, savedCuisines: savedCuisines.split(',') })
        : null,
    [criteria, presets, surprise, savedCount, savedCuisines],
  );
  useNearbyExtras(plan);
  const pool = useMemo(() => [...saved, ...extras], [saved, extras]);
  const spotById = useMemo(() => new Map([...spots, ...extras].map((sp) => [sp.id, sp])), [spots, extras]);

  // What's on the wheel after hand-picking.
  const wheelIds = useMemo(() => {
    const on = pool.filter((sp) => !excluded.includes(sp.id)).map((sp) => sp.id);
    return on.length >= 2 ? on : pool.map((sp) => sp.id);
  }, [pool, excluded]);

  // Keep tonight's wheel in step with the pool (also starts a new one after "Let's go").
  useEffect(() => {
    if (wheelIds.length >= 2) sync(wheelIds, (id) => spotById.get(id)?.learnedWeight ?? 1);
  }, [wheelIds, session, sync, spotById]);

  const segments = useMemo(() => (session ? layoutSegments(session.slices) : []), [session]);
  const labels = useMemo(
    () =>
      segments.map((s) => {
        const sp = spotById.get(s.spotId);
        return { spotId: s.spotId, text: sp ? `${isNearbyId(sp.id) ? '✨' : spotEmoji(sp)} ${sp.name}` : '' };
      }),
    [segments, spotById],
  );
  const swatches = useMemo(() => sliceColors(segments.length, colors.wheel), [segments.length, colors.wheel]);

  const wheelRef = useRef<WheelHandle>(null);
  const [spinning, setSpinning] = useState(false);
  const [presetPicker, setPresetPicker] = useState(false);
  const lastHaptic = useRef(0);

  useEffect(() => {
    sfx.prepare();
  }, []);

  // Ticks follow the wheel: loud and crisp while it races, softer as it slows.
  const onTick = useCallback((speed: number) => {
    const strength = Math.min(1, speed / FULL_TICK_SPEED);
    sfx.tick(strength);
    const now = Date.now();
    if (now - lastHaptic.current >= MIN_TICK_HAPTIC_GAP_MS) {
      lastHaptic.current = now;
      haptic.tick(strength);
    }
  }, []);

  const [weakFlick, setWeakFlick] = useState(false);
  const [wheelHeld, setWheelHeld] = useState(false);
  const weakFlickTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onWeakFlick = useCallback(() => {
    setWeakFlick(true);
    clearTimeout(weakFlickTimer.current);
    weakFlickTimer.current = setTimeout(() => setWeakFlick(false), WEAK_FLICK_HINT_MS);
  }, []);
  useEffect(() => () => clearTimeout(weakFlickTimer.current), []);

  /** Spin at `velocity` deg/s (signed, + is clockwise) from a flick, or 0 for a standard spin. */
  const spin = useCallback(
    async (velocity: number) => {
      const wheel = wheelRef.current;
      if (spinning || !wheel || !session || segments.length < 2) return;
      const feel: SpinFeel = reduceMotion ? 'short' : spinLength;
      // Fairness: pick the winner first, then plan the slowdown so the wheel stops on it.
      const winner = pickWinner(segments);
      const plan = planSpin(wheel.rotation(), landingAngle(winner), velocity, feel);
      const settle = reduceMotion ? 0 : settleDegrees(winner.sweep);
      const final = session.finalSpin;

      // Spent as the wheel starts, so closing the app mid-spin doesn't give the free spin back.
      usePurchaseStore.getState().spendPreviewSpin();
      setSpinning(true);
      setWeakFlick(false);
      haptic.light();
      AccessibilityInfo.announceForAccessibility(final ? 'Final spin. Spinning…' : 'Spinning…');
      // Opening or closing the phone mid-spin moves the wheel to another pane (a new wheel), and the old
      // one's animation never reports back. The result still lands when the spin would have ended.
      const longest = plan.durationMs + (settle > 0 ? SETTLE_MS : 0) + SPIN_GRACE_MS;
      await Promise.race([wheel.spin(plan, settle), new Promise<void>((r) => setTimeout(r, longest))]);
      sfx.land();
      haptic.heavy();
      wheel.reveal(winner.spotId);
      setTimeout(() => {
        setResult({ spotId: winner.spotId, final, only: false });
        setSpinning(false);
        router.push('/result');
        setTimeout(() => wheelRef.current?.reveal(null), CLEAR_REVEAL_MS);
      }, REVEAL_DELAY_MS);
    },
    [spinning, session, segments, reduceMotion, spinLength, setResult],
  );

  // Widget / Siri asked for a spin: wait for the wheel (and any ✨ places still loading), then spin.
  const waitingNearby = !!plan && nearbyStatus === 'loading';
  useEffect(() => {
    if (!autoSpin || spinning || waitingNearby) return;
    if (pool.length < 2) {
      setAutoSpin(false); // Nothing to spin: the screen explains why.
      return;
    }
    if (segments.length < 2) return;
    const t = setTimeout(() => {
      setAutoSpin(false);
      setPresetPicker(false);
      spin(0);
    }, AUTO_SPIN_DELAY_MS);
    return () => clearTimeout(t);
  }, [autoSpin, spinning, waitingNearby, pool.length, segments.length, spin, setAutoSpin]);

  const pickOnly = () => {
    haptic.success();
    setResult({ spotId: pool[0].id, final: true, only: true });
    router.push('/result');
  };

  /** Changing how the wheel is built drops tonight's rejections, so check first. */
  const guard = (action: () => void) => {
    const n = session?.rejections.length ?? 0;
    if (!n) return action();
    haptic.warning();
    Alert.alert('Start a new wheel?', `Tonight’s ${n} ${n === 1 ? 'rejection' : 'rejections'} will be cleared.`, [
      { text: 'Keep this wheel', style: 'cancel' },
      { text: 'New wheel', style: 'destructive', onPress: action },
    ]);
  };

  const apply = (next: SpinCriteria) => guard(() => setCriteria(next));

  const onMode = (mode: SpinMode) => {
    setPresetPicker(mode === 'preset');
    if (mode === 'quick' && criteria.kind !== 'quick') apply({ kind: 'quick' });
    if (mode === 'questionnaire') guard(() => router.push('/questionnaire'));
    if (mode === 'category') guard(() => router.push('/category'));
  };

  const onToggleSlice = (id: string) => {
    const isOn = !excluded.includes(id);
    if (isOn && wheelIds.length <= 2) {
      haptic.warning();
      Alert.alert('Keep at least 2 slices', 'The wheel needs a real choice to make.');
      return;
    }
    haptic.select();
    toggleExcluded(id);
  };

  const shownMode: SpinMode = presetPicker ? 'preset' : criteria.kind;
  const answers = answersFor(criteria, presets);
  const activePreset = criteria.kind === 'preset' ? presets.find((p) => p.id === criteria.presetId) : undefined;
  const compactWheel = Math.min(layout.width - layout.edge.left - layout.edge.right, 360);
  const rejected = session?.rejections.length ?? 0;
  const final = !!session?.finalSpin;
  const favoriteCount = spots.filter((s) => s.favorite).length;

  // ---- Pieces ----

  const summary = (() => {
    if (criteria.kind === 'quick') {
      return { text: `All ${favoriteCount} ${favoriteCount === 1 ? 'favorite' : 'favorites'}`, action: undefined };
    }
    if (criteria.kind === 'category') {
      return {
        text: `She picked ${categoriesLabel(criteria.categories)}`,
        action: { label: 'Change', onPress: () => guard(() => router.push('/category')) },
      };
    }
    const prefix = activePreset
      ? `${activePreset.emoji} ${activePreset.name}: `
      : criteria.kind === 'questionnaire' && criteria.label
        ? `${criteria.label}: `
        : '';
    return {
      text: prefix + answersSummary(answers!, { locationOff }),
      action: { label: 'Edit', onPress: () => guard(() => router.push('/questionnaire')) },
    };
  })();

  const presetRow = shownMode === 'preset' && (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetRow}>
      {presets.map((p) => (
        <Chip
          key={p.id}
          label={p.name}
          emoji={p.emoji}
          selected={criteria.kind === 'preset' && criteria.presetId === p.id}
          onPress={() => apply({ kind: 'preset', presetId: p.id })}
        />
      ))}
      <Chip label="Edit presets" emoji="✏️" selected={false} onPress={() => router.push('/presets')} />
    </ScrollView>
  );

  // Once iOS won't ask again, searching again can't help: only Settings can turn location on.
  const locationBlocked = nearbyStatus === 'noLocation' && locationStatus === 'denied' && !canAskLocation;
  const locationButton =
    locationBlocked ? (
      <Button title="Turn on location in Settings" variant="secondary" icon="settings-outline" onPress={() => Linking.openSettings()} />
    ) : (
      <Button title="Try again" variant="secondary" icon="refresh" onPress={retryNearby} />
    );

  const surpriseNote = !surprise
    ? 'Adds 1–2 places nearby you haven’t tried.'
    : !plan
      ? 'On. Nothing nearby fits this wheel.'
      : nearbyStatus === 'loading'
        ? 'Finding new places nearby…'
        : nearbyStatus === 'noLocation'
          ? 'Needs your location.'
          : nearbyStatus === 'error'
            ? 'Couldn’t reach Apple Maps.'
            : nearbyStatus === 'ready' && !extras.length
              ? 'No new places nearby match.'
              : 'On. New places nearby join the wheel.';

  const setSurprise = (on: boolean) => {
    haptic.select();
    setSettings({ surprise: on });
  };
  const surpriseRetry =
    surprise && (nearbyStatus === 'noLocation' || nearbyStatus === 'error') ? (
      <Pressable
        onPress={locationBlocked ? () => Linking.openSettings() : retryNearby}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={locationBlocked ? 'Turn on location in Settings' : 'Try finding new places again'}>
        <Ionicons name={locationBlocked ? 'settings-outline' : 'refresh'} size={20} color={colors.primaryInk} />
      </Pressable>
    ) : null;

  // Other phones get a chip beside the summary: the card pushed Spin off the screen there.
  const chipInk = surprise ? colors.primaryText : colors.text;
  const surpriseChip =
    placesAvailable && !foldable ? (
      <Chip
        label="Surprise me"
        leading={
          surprise && nearbyStatus === 'loading' ? (
            <ActivityIndicator size="small" color={chipInk} />
          ) : (
            <Ionicons name={surprise ? 'sparkles' : 'sparkles-outline'} size={16} color={chipInk} />
          )
        }
        selected={surprise}
        toggle
        disabled={spinning}
        onPress={() => setSettings({ surprise: !surprise })}
        accessibilityLabel="Surprise me: add new places nearby"
      />
    ) : null;
  // On, but adding nothing: the chip can't say why, so a line under it does.
  const surpriseProblem =
    surprise &&
    (!plan ||
      nearbyStatus === 'noLocation' ||
      nearbyStatus === 'error' ||
      (nearbyStatus === 'ready' && !extras.length));

  // Foldables have room for the whole card. It toggles anywhere; VoiceOver skips it and reads the switch.
  const surpriseRow = placesAvailable && foldable ? (
    <Pressable
      accessible={false}
      disabled={spinning}
      onPress={() => setSurprise(!surprise)}
      style={({ pressed }) => [styles.surpriseRow, pressed && { opacity: 0.7 }]}>
      <Text style={styles.surpriseEmoji}>✨</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.surpriseTitle}>Surprise me</Text>
        <Text style={styles.surpriseNote}>{surpriseNote}</Text>
      </View>
      {surprise && nearbyStatus === 'loading' ? <ActivityIndicator color={colors.primaryInk} /> : null}
      {surpriseRetry}
      <Switch
        value={surprise}
        disabled={spinning}
        onValueChange={setSurprise}
        trackColor={{ true: colors.primary }}
        accessibilityLabel="Surprise me: add new places nearby"
      />
    </Pressable>
  ) : null;

  const tooFew = () => {
    const loosen = answers ? loosenings(spots, answers, here) : [];
    const n = pool.length;
    const source = answers?.source ?? 'favorites';
    // §3.2: when filters leave too few, offer to pull in new places nearby.
    const canAddNearby =
      placesAvailable && !!answers && (source === 'favorites' || source === 'all') && nearbyStatus !== 'noLocation';
    const title =
      criteria.kind === 'quick'
        ? n === 0
          ? 'Star at least 2 favorites'
          : 'Only one favorite'
        : n === 0
          ? 'Nothing matches'
          : 'Only one spot matches';
    const body =
      criteria.kind === 'quick'
        ? n === 0
          ? 'Every favorite becomes a slice on the wheel. Tap the star on a spot to add it.'
          : `No contest: it’s ${pool[0].name}. Star another spot to give the wheel a real choice.`
        : criteria.kind === 'category'
          ? n === 0
            ? `You don’t have any spots saved for ${categoriesLabel(criteria.categories)}.`
            : `${pool[0].name} is your only spot for ${categoriesLabel(criteria.categories)}.`
          : n === 0
            ? 'Loosen a filter to put spots back on the wheel.'
            : `It’s ${pool[0].name}, unless you loosen a filter.`;
    const nearbyNote =
      nearbyStatus === 'noLocation'
        ? 'Turn on location to fill the wheel with new places nearby.'
        : nearbyStatus === 'error'
          ? 'Couldn’t reach Apple Maps for new places nearby.'
          : nearbyStatus === 'ready' && plan
            ? 'No new places nearby match, either.'
            : null;
    return (
      <Card style={styles.tooFew}>
        <Text style={styles.tooFewTitle}>{title}</Text>
        <Text style={styles.tooFewBody}>{body}</Text>
        {nearbyNote ? <Text style={styles.tooFewBody}>{nearbyNote}</Text> : null}
        {n === 1 ? <Button title={`Pick ${pool[0].name}`} icon="checkmark" onPress={pickOnly} /> : null}
        {nearbyStatus === 'noLocation' || nearbyStatus === 'error' ? locationButton : null}
        {canAddNearby ? (
          <Button
            title="Add new places nearby"
            variant="secondary"
            icon="navigate-outline"
            onPress={() => {
              haptic.select();
              const label =
                criteria.kind === 'questionnaire' ? criteria.label : `${criteriaLabel(criteria, presets)} (+ nearby)`;
              setCriteria({ kind: 'questionnaire', answers: { ...answers, source: 'mix' }, label });
            }}
          />
        ) : null}
        {loosen.map((l) => (
          <Button
            key={l.key}
            title={`${l.label} (${l.count} spots)`}
            variant="secondary"
            icon="options-outline"
            onPress={() => {
              haptic.select();
              // Keep the origin in the label: "Date night (loosened)" in History, not just "Questions".
              const label =
                criteria.kind === 'questionnaire'
                  ? criteria.label
                  : `${criteriaLabel(criteria, presets)} (loosened)`;
              setCriteria({ kind: 'questionnaire', answers: l.answers, label });
            }}
          />
        ))}
        {criteria.kind === 'category' ? (
          <Button title="Change categories" variant="secondary" icon="grid-outline" onPress={() => router.push('/category')} />
        ) : null}
        {criteria.kind !== 'quick' ? (
          <Button title="Back to Quick spin" variant="ghost" icon="flash-outline" onPress={() => setCriteria({ kind: 'quick' })} />
        ) : (
          <Button title="Go to Spots" variant="ghost" icon="restaurant-outline" onPress={() => router.navigate('/spots')} />
        )}
      </Card>
    );
  };

  const sliceList = (
    <>
      <SectionTitle>On the wheel</SectionTitle>
      <Card style={styles.sliceList}>
        {pool.map((sp) => {
          const i = segments.findIndex((s) => s.spotId === sp.id);
          const on = i >= 0;
          const seg = segments[i];
          const slice = session?.slices[i];
          return (
            <Pressable
              key={sp.id}
              disabled={spinning}
              onPress={() => onToggleSlice(sp.id)}
              accessibilityRole="switch"
              accessibilityState={{ checked: on, disabled: spinning }}
              accessibilityLabel={`${sp.name}${on ? `, ${Math.round(seg.share * 100)} percent chance` : ', off tonight'}`}
              accessibilityHint={on ? 'Takes this slice off the wheel for tonight' : 'Puts this slice back on the wheel'}
              style={({ pressed }) => [styles.sliceRow, pressed && { opacity: 0.7 }]}>
              <View
                style={[
                  styles.swatch,
                  on ? { backgroundColor: swatches[i] } : { borderWidth: 2, borderColor: colors.border },
                ]}
              />
              <Text style={[styles.sliceText, !on && styles.sliceOff]} numberOfLines={1}>
                {isNearbyId(sp.id) ? '✨' : spotEmoji(sp)} {sp.name}
              </Text>
              {isNearbyId(sp.id) && !slice?.touched ? <Text style={styles.tagNew}>new</Text> : null}
              {slice?.touched ? <Text style={styles.tag}>rejected</Text> : null}
              {on ? (
                <Text style={styles.share}>{Math.round(seg.share * 100)}%</Text>
              ) : (
                <Text style={styles.tag}>off</Text>
              )}
              <Ionicons
                name={on ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={on ? colors.primaryInk : colors.textMuted}
              />
            </Pressable>
          );
        })}
      </Card>
      <Text style={styles.hint}>Tap a spot to switch it off for tonight.</Text>
    </>
  );

  // ---- Screen ----

  const ready = spots.length > 0 && pool.length >= 2;
  const loadingNearby = pool.length < 2 && nearbyStatus === 'loading' && !!plan;

  // Only the final spin gets a line above the wheel.
  const status = final ? (
    <View style={styles.status}>
      <View style={styles.finalBanner} accessibilityRole="alert">
        <Text style={styles.finalText}>🔒 Final spin. No take-backs.</Text>
      </View>
    </View>
  ) : null;

  const wheel = (size: number) =>
    segments.length >= 2 ? (
      <View style={styles.wheelWrap}>
        <Wheel
          ref={wheelRef}
          segments={segments}
          labels={labels}
          size={size}
          disabled={spinning}
          onTick={onTick}
          onSpinRequest={spin}
          onWeakFlick={onWeakFlick}
          onHoldChange={setWheelHeld}
          accessibilityLabel={`Wheel with ${segments.length} slices: ${labels.map((l) => l.text).join(', ')}`}
        />
        <Tape style={{ top: 44, left: size * 0.02, transform: [{ rotate: '-40deg' }] }} />
        <Tape style={{ bottom: 18, right: size * 0.02, transform: [{ rotate: '-40deg' }] }} />
      </View>
    ) : (
      <View style={{ height: size }} />
    );

  const spinActions = (
    <>
      <Button
        title={spinning ? 'Spinning…' : final ? 'Final spin' : 'Spin'}
        icon={final ? 'lock-closed' : 'sync'}
        disabled={spinning}
        onPress={() => spin(0)}
        style={styles.cta}
      />
      <Text style={[styles.hint, weakFlick && styles.hintStrong]} accessibilityLiveRegion="polite">
        {weakFlick ? 'Give it a real flick! A gentle push doesn’t count.' : 'Tap the wheel, or grab it and flick.'}
      </Text>
      {rejected > 0 && !spinning ? <Button title="Start over" variant="ghost" icon="refresh" onPress={reset} /> : null}
    </>
  );

  const hero = (withLogo: boolean) => (
    <View style={styles.hero}>
      {withLogo ? <Logo size={180} /> : null}
      <Text style={styles.heroTitle}>Add a few spots</Text>
      <Text style={styles.heroBody}>Restaurants, cuisines, or stay-home options. Each one becomes a slice.</Text>
      <Button title="Add a spot" icon="add" onPress={() => router.push(ADD_SPOT_ROUTE)} style={styles.cta} />
      <Button
        title="Add starter home options"
        variant="secondary"
        icon="home-outline"
        onPress={() => {
          addSpots(STARTER_HOME_SPOTS);
          haptic.success();
        }}
        style={styles.ctaSmall}
      />
    </View>
  );

  const pickingPreset = shownMode === 'preset' && criteria.kind !== 'preset';
  const setup = (
    <>
      <ModeBar value={shownMode} onSelect={onMode} disabled={spinning} />
      {presetRow}
      <View style={styles.summaryRow}>
        <Text style={styles.summary} numberOfLines={2}>
          {pickingPreset ? 'Pick a preset to build the wheel.' : summary.text}
        </Text>
        {!pickingPreset && summary.action && !spinning ? (
          <Pressable onPress={summary.action.onPress} hitSlop={10} accessibilityRole="button">
            <Text style={styles.summaryAction}>{summary.action.label}</Text>
          </Pressable>
        ) : null}
        {surpriseChip}
      </View>
      {/* With too few slices the card below already explains, so don't say it twice. */}
      {surpriseChip && surpriseProblem && ready ? (
        <View style={styles.surpriseAlert}>
          <Text style={styles.surpriseAlertText}>{surpriseNote}</Text>
          {surpriseRetry}
        </View>
      ) : null}
      {surpriseRow}
      {loadingNearby ? (
        <Card style={styles.tooFew}>
          <ActivityIndicator color={colors.primaryInk} />
          <Text style={[styles.tooFewBody, { textAlign: 'center' }]}>Finding places nearby…</Text>
        </Card>
      ) : pool.length < 2 ? (
        tooFew()
      ) : null}
    </>
  );

  const title = <ScreenTitle title="Nomwheel" subtitle="Where are we eating?" right={<AddSpotButton disabled={spinning} />} />;

  // Phone, or the Duo folded: one scrolling column.
  const compact = (
    <>
      {title}
      <SpinPreviewBar />
      {/* iOS scrolls natively even while the wheel holds the touch, so lock it while a finger is on the wheel. */}
      <ScrollView
        contentContainerStyle={[styles.content, { paddingLeft: layout.edge.left, paddingRight: layout.edge.right, paddingBottom: tabClearance }]}
        contentInsetAdjustmentBehavior="automatic"
        scrollEnabled={!spinning && !wheelHeld}>
        {spots.length === 0 ? (
          hero(true)
        ) : (
          <>
            {setup}
            {ready ? (
              <>
                {status}
                {wheel(compactWheel)}
                {spinActions}
                {sliceList}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </>
  );

  // Open: the wheel and Spin get the left pane, the setup scrolls on the right.
  const wheelPane = (
    <WheelPane
      title={title}
      status={ready ? status : null}
      wheel={ready ? wheel : null}
      empty={<Logo size={180} />}
      footer={ready ? spinActions : null}
      bottom={layout.insets.bottom + spacing.lg}
    />
  );
  const controlsPane = (
    <ControlsPane
      top={layout.insets.top + spacing.lg}
      bottom={tabClearance}
      scrollEnabled={!spinning}>
      {spots.length === 0 ? (
        <View style={styles.centerFill}>{hero(false)}</View>
      ) : (
        <>
          {setup}
          {ready ? sliceList : null}
        </>
      )}
    </ControlsPane>
  );

  return (
    <View style={styles.root}>
      <ScreenArt />
      <FoldPanes layout={layout} compact={compact} first={wheelPane} second={controlsPane} />
    </View>
  );
}

/** The wheel's pane on a big display: as big a wheel as the pane allows. */
function WheelPane({
  title,
  status,
  wheel,
  empty,
  footer,
  bottom,
}: {
  title: ReactNode;
  status: ReactNode;
  wheel: ((size: number) => ReactNode) | null;
  empty: ReactNode;
  footer: ReactNode;
  bottom: number;
}) {
  const styles = useStyles();
  const pad = usePanePadding();
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);
  // The wheel draws 14pt of pointer above its disc, and its wrapper adds a small margin above and below.
  const size = area ? Math.floor(Math.min(area.width, area.height - 14 - spacing.sm * 2, WHEEL_MAX_EXPANDED)) : 0;
  return (
    <View style={{ flex: 1, paddingBottom: bottom }}>
      {title}
      <SpinPreviewBar />
      <View style={[{ flex: 1 }, pad]}>
        {status}
        <View style={styles.wheelArea} onLayout={(e) => setArea(e.nativeEvent.layout)}>
          {wheel ? (size > 0 ? wheel(size) : null) : empty}
        </View>
        {footer}
      </View>
    </View>
  );
}

/** The setup's pane on a big display: a scrolling column, clear of the fold and the rail. */
function ControlsPane({
  top,
  bottom,
  scrollEnabled,
  children,
}: {
  top: number;
  bottom: number;
  scrollEnabled: boolean;
  children: ReactNode;
}) {
  const pad = usePanePadding();
  return (
    <ScrollView scrollEnabled={scrollEnabled} contentContainerStyle={[pad, { flexGrow: 1, paddingTop: top, paddingBottom: bottom }]}>
      {children}
    </ScrollView>
  );
}

const useStyles = makeStyles((c, t) => ({
  root: { flex: 1, backgroundColor: c.background },
  content: { paddingTop: 0, paddingBottom: spacing.xxl },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  heroTitle: { ...display(t, 22), color: c.text, textAlign: 'center', marginTop: spacing.lg },
  heroBody: { fontSize: 15, color: c.textMuted, textAlign: 'center', lineHeight: 21, paddingHorizontal: spacing.lg },
  cta: { marginTop: spacing.md, alignSelf: 'stretch' },
  ctaSmall: { alignSelf: 'stretch' },
  presetRow: { gap: spacing.sm, paddingTop: spacing.md },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  summary: { flex: 1, fontSize: 14, color: c.textMuted, fontWeight: '600', ...overArt(t) },
  summaryAction: { fontSize: 15, color: c.primaryInk, fontWeight: '800', ...overArt(t) },
  surpriseAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  surpriseAlertText: { flexShrink: 1, fontSize: 13, color: c.textMuted, ...plate(t) },
  tooFew: { gap: spacing.sm, marginTop: spacing.lg },
  tooFewTitle: { ...display(t, 20), color: c.text },
  tooFewBody: { fontSize: 15, color: c.textMuted, lineHeight: 21, marginBottom: spacing.sm },
  status: { alignItems: 'center', minHeight: 36, justifyContent: 'center', marginTop: spacing.sm },
  finalBanner: {
    backgroundColor: c.primarySoft,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  finalText: { color: c.primaryInk, fontWeight: '800', fontSize: 15 },
  wheelWrap: { alignItems: 'center', marginVertical: spacing.sm },
  wheelArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centerFill: { flex: 1, justifyContent: 'center' },
  hint: { fontSize: 13, color: c.textMuted, textAlign: 'center', marginTop: spacing.sm, ...plate(t) },
  hintStrong: { color: c.primaryInk, fontWeight: '700' },
  sliceList: { gap: spacing.md },
  sliceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 32 },
  swatch: { width: 14, height: 14, borderRadius: radius.sm / 2 },
  sliceText: { fontSize: 16, color: c.text, flex: 1 },
  sliceOff: { color: c.textMuted, textDecorationLine: 'line-through' },
  tag: {
    fontSize: 12,
    fontWeight: '700',
    color: c.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tagNew: {
    fontSize: 12,
    fontWeight: '800',
    color: c.primaryInk,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  surpriseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    ...outlined(t),
  },
  surpriseEmoji: { fontSize: 22 },
  surpriseTitle: { fontSize: 16, fontWeight: '700', color: c.text },
  surpriseNote: { fontSize: 13, color: c.textMuted, marginTop: 2 },
  share: { fontSize: 15, fontWeight: '700', color: c.textMuted, minWidth: 40, textAlign: 'right' },
}));
