import Ionicons from '@/components/Icon';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/Logo';
import { Button, type IconName } from '@/components/ui';
import { missingStarterSpots, STARTER_HOME_SPOTS, spotEmoji } from '@/domain/catalog';
import { haptic } from '@/lib/haptics';
import { FOLD_PAD, FoldPanes, useAdaptiveLayout, usePane, usePanePadding } from '@/lib/layout';
import { ADD_SPOT_ROUTE, placesAvailable } from '@/lib/places';
import { useLocationStore } from '@/stores/locationStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useSpotsStore } from '@/stores/spotsStore';
import { display, makeStyles, outlined, radius, spacing, useTheme } from '@/theme';

type Step = 'welcome' | 'spots' | 'location' | 'siri';

// §3.12: what it does → first spots → location (explained) → optional Siri tip.
const STEPS: Step[] = placesAvailable ? ['welcome', 'spots', 'location', 'siri'] : ['welcome', 'spots', 'siri'];

/** First-run intro. Also reachable from Settings ("Show the intro again"). */
export default function Onboarding() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const layout = useAdaptiveLayout();
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;
  const locationStatus = useLocationStore((s) => s.status);

  const finish = () => {
    haptic.success();
    useSettingsStore.getState().set({ onboarded: true });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const next = () => {
    if (last) return finish();
    haptic.select();
    setIndex(index + 1);
  };

  const nextLabel = last
    ? 'Start spinning'
    : step === 'location' && locationStatus !== 'granted'
      ? 'Not now'
      : 'Next';

  const column = (top: number, bottom: number) => (
    <PaneColumn top={top} bottom={bottom}>
      <View style={styles.topBar}>
        <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <View key={s} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
        {index > 0 ? <Button title="Back" variant="ghost" onPress={() => setIndex(index - 1)} style={styles.topButton} /> : null}
        {!last ? <Button title="Skip" variant="ghost" onPress={finish} style={styles.topButton} /> : null}
      </View>

      <ScrollView contentContainerStyle={styles.content} key={step}>
        {step === 'welcome' ? <Welcome /> : null}
        {step === 'spots' ? <FirstSpots /> : null}
        {step === 'location' ? <Location /> : null}
        {step === 'siri' ? <Siri /> : null}
      </ScrollView>

      <Button title={nextLabel} icon={last ? 'sync' : undefined} onPress={next} style={styles.footerButton} />
    </PaneColumn>
  );

  const bottom = insets.bottom + spacing.md;
  return (
    <View style={styles.root}>
      {/* Open: the step's picture gets the first pane; words and buttons stay clear of the fold. */}
      <FoldPanes
        layout={layout}
        compact={column(insets.top + spacing.sm, bottom)}
        first={
          <View style={styles.bigHero}>
            {step === 'welcome' ? <Logo size={Math.min(240, Math.min(layout.width, layout.height) / 2 - spacing.xxl * 2)} /> : <HeroIcon icon={STEP_ICONS[step]} big />}
          </View>
        }
        second={column(layout.kind === 'sideBySide' ? insets.top + spacing.sm : FOLD_PAD, bottom)}
      />
    </View>
  );
}

const STEP_ICONS: Record<Exclude<Step, 'welcome'>, IconName> = {
  spots: 'restaurant-outline',
  location: 'navigate',
  siri: 'mic',
};

function PaneColumn({ top, bottom, children }: { top: number; bottom: number; children: ReactNode }) {
  return <View style={[{ flex: 1, paddingTop: top, paddingBottom: bottom }, usePanePadding()]}>{children}</View>;
}

function HeroIcon({ icon, big }: { icon: IconName; big?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={[styles.heroIcon, big && styles.heroIconBig]}>
      <Ionicons name={icon} size={big ? 80 : 48} color={colors.primaryInk} />
    </View>
  );
}

function Title({ children, body }: { children: string; body: string }) {
  const styles = useStyles();
  return (
    <>
      <Text style={styles.title} accessibilityRole="header">
        {children}
      </Text>
      <Text style={styles.body}>{body}</Text>
    </>
  );
}

function Feature({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.feature}>
      <View style={styles.featureIcon}>
        <Ionicons name={icon} size={22} color={colors.primaryInk} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureBody}>{body}</Text>
      </View>
    </View>
  );
}

function Hero({ icon, children }: { icon?: IconName; children?: ReactNode }) {
  const styles = useStyles();
  // Open, the picture has the other pane to itself.
  if (usePane().pane === 'second') return null;
  return <View style={styles.hero}>{children ?? <HeroIcon icon={icon!} />}</View>;
}

function Welcome() {
  return (
    <>
      <Hero>
        <Logo size={150} />
      </Hero>
      <Title body="Nomwheel answers it with a wheel, so nobody has to.">Where are we eating?</Title>
      <View style={{ gap: spacing.lg, marginTop: spacing.xl }}>
        <Feature icon="restaurant" title="Save your spots" body="Restaurants, cuisines, or a night in. Each one is a slice." />
        <Feature
          icon="options"
          title="Filter, then spin"
          body="By mood, budget or distance, or just spin your favorites. The odds are always fair."
        />
        <Feature
          icon="close-circle"
          title="Not feeling it?"
          body="Reject and spin again. Once every slice has had its turn, the final spin sticks."
        />
      </View>
    </>
  );
}

function FirstSpots() {
  const styles = useStyles();
  const { colors } = useTheme();
  const spots = useSpotsStore((s) => s.spots);
  const addSpots = useSpotsStore((s) => s.addSpots);
  const favorites = spots.filter((s) => s.favorite).length;
  const ready = favorites >= 2;
  const missingStarters = missingStarterSpots(spots);

  return (
    <>
      <Hero icon="restaurant-outline" />
      <Title body="Every favorite is a slice on the wheel. Two make a wheel; more make it fun.">
        Add your first spots
      </Title>
      <View style={[styles.status, ready && styles.statusReady]}>
        <Ionicons
          name={ready ? 'checkmark-circle' : 'ellipse-outline'}
          size={20}
          color={ready ? colors.success : colors.textMuted}
        />
        <Text style={styles.statusText}>
          {spots.length === 0
            ? 'No spots yet'
            : `${spots.length} ${spots.length === 1 ? 'spot' : 'spots'} · ${favorites} ${favorites === 1 ? 'favorite' : 'favorites'}`}
          {ready ? '. Ready to spin!' : ''}
        </Text>
      </View>
      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        {placesAvailable ? (
          <Button title="Search Apple Maps" icon="search" onPress={() => router.push(ADD_SPOT_ROUTE)} />
        ) : null}
        <Button
          title="Add one by hand"
          variant={placesAvailable ? 'secondary' : 'primary'}
          icon="create-outline"
          onPress={() => router.push('/spot/new')}
        />
        <Button
          title={missingStarters.length ? 'Add starter home options' : 'Home options added'}
          variant="secondary"
          icon={missingStarters.length ? 'home-outline' : 'checkmark'}
          disabled={!missingStarters.length}
          onPress={() => {
            addSpots(missingStarters);
            haptic.success();
          }}
        />
      </View>
      {spots.length ? (
        <View style={styles.spotChips}>
          {spots.slice(0, 8).map((s) => (
            <Text key={s.id} style={styles.spotChip} numberOfLines={1}>
              {spotEmoji(s)} {s.name}
            </Text>
          ))}
          {spots.length > 8 ? <Text style={styles.spotChip}>+{spots.length - 8} more</Text> : null}
        </View>
      ) : (
        <Text style={styles.small}>Starter home options: {STARTER_HOME_SPOTS.map((s) => s.name).join(', ')}.</Text>
      )}
    </>
  );
}

function Location() {
  const styles = useStyles();
  const { colors } = useTheme();
  const status = useLocationStore((s) => s.status);
  const canAsk = useLocationStore((s) => s.canAsk);
  const loading = useLocationStore((s) => s.loading);
  const locate = useLocationStore((s) => s.locate);

  return (
    <>
      <Hero icon="navigate" />
      <Title body="See how far each spot is, filter by distance, and let new places nearby join the wheel.">
        How far is it?
      </Title>
      <Text style={styles.body}>
        Your location is used only while Nomwheel is open, and it never leaves this phone.
      </Text>
      <View style={{ marginTop: spacing.xl }}>
        {status === 'granted' ? (
          <View style={[styles.status, styles.statusReady]}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={styles.statusText}>Location is on.</Text>
          </View>
        ) : status === 'denied' && !canAsk ? (
          <View style={styles.status}>
            <Ionicons name="close-circle-outline" size={20} color={colors.textMuted} />
            <Text style={styles.statusText}>Location is off. You can turn it on later in Settings.</Text>
          </View>
        ) : (
          <Button
            title={loading ? 'Waiting for permission…' : 'Allow location'}
            icon="navigate-outline"
            disabled={loading}
            onPress={() => locate()}
          />
        )}
      </View>
    </>
  );
}

function Siri() {
  const styles = useStyles();
  return (
    <>
      <Hero icon="mic" />
      <Title body="Siri can spin for you, no tapping needed.">Ask Siri</Title>
      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        <Text style={styles.phrase}>“Hey Siri, spin Nomwheel”</Text>
        <Text style={styles.phrase}>“Hey Siri, where are we eating in Nomwheel?”</Text>
        <Text style={styles.phrase}>“Hey Siri, spin Nomwheel for Date night”</Text>
      </View>
      <Text style={[styles.body, { marginTop: spacing.lg }]}>
        Rather just say “Hey Siri, where are we eating?” That takes a 20-second Shortcut.
      </Text>
      <Button
        title="Show me how"
        variant="secondary"
        icon="mic-outline"
        onPress={() => router.push('/siri')}
        style={{ marginTop: spacing.md }}
      />
      <Text style={styles.small}>
        There’s a Home Screen widget too: touch and hold the Home Screen, tap Edit, then Add Widget.
      </Text>
    </>
  );
}

const useStyles = makeStyles((c, t) => ({
  root: { flex: 1, backgroundColor: c.background },
  bigHero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroIconBig: { width: 168, height: 168, borderRadius: 84 },
  topBar: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: spacing.sm },
  topButton: { paddingHorizontal: spacing.sm, minHeight: 36 },
  dots: { flex: 1, flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.border },
  dotOn: { width: 22, backgroundColor: c.primary },
  content: { paddingVertical: spacing.lg },
  hero: { alignItems: 'center', marginBottom: spacing.xl, marginTop: spacing.md },
  heroIcon: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...display(t, 30), color: c.text, letterSpacing: t.type.display ? 0 : -0.4 },
  body: { fontSize: 17, color: c.textMuted, lineHeight: 24, marginTop: spacing.sm },
  small: { fontSize: 14, color: c.textMuted, lineHeight: 20, marginTop: spacing.lg },
  feature: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { fontSize: 17, fontWeight: '700', color: c.text },
  featureBody: { fontSize: 15, color: c.textMuted, lineHeight: 21, marginTop: 2 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: c.surface,
    ...outlined(t),
  },
  statusReady: { borderColor: c.success },
  statusText: { flex: 1, fontSize: 15, fontWeight: '600', color: c.text },
  spotChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg },
  spotChip: {
    fontSize: 14,
    color: c.text,
    backgroundColor: c.surfaceAlt,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    overflow: 'hidden',
    maxWidth: '100%',
  },
  phrase: {
    fontSize: 17,
    fontWeight: '700',
    color: c.text,
    backgroundColor: c.surface,
    ...outlined(t),
    borderRadius: radius.md,
    padding: spacing.md,
    overflow: 'hidden',
  },
  footerButton: { alignSelf: 'stretch' },
}));
