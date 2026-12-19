import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { useTabBarClearance } from '@/components/TabBar';
import Ionicons from '@/components/Icon';
import { PreviewBar, useEndPreviewOnLeave } from '@/components/PreviewBar';
import { ScreenTitle } from '@/components/Screen';
import { ScreenArt } from '@/components/ThemeDecor';
import { Button, Card, Chip, ChipRow, Segmented, SectionTitle } from '@/components/ui';
import { MiniWheel } from '@/components/ThemePicker';
import { missingStarterSpots } from '@/domain/catalog';
import type { Units } from '@/domain/geo';
import { widgetPresetOf } from '@/domain/launch';
import { useAppIconOnLeave } from '@/lib/appIcon';
import { haptic } from '@/lib/haptics';
import { FOLD_PAD, FoldPanes, useAdaptiveLayout, usePanePadding } from '@/lib/layout';
import { PRIVACY_URL, SUPPORT_URL } from '@/lib/links';
import { placesAvailable } from '@/lib/places';
import { useLocationStore } from '@/stores/locationStore';
import { ownedLook, useEntitlements, usePurchaseStore } from '@/stores/purchaseStore';
import { useHistoryStore } from '@/stores/historyStore';
import { usePresetsStore } from '@/stores/presetsStore';
import { useSettingsStore, type SpinLength, type ThemePreference } from '@/stores/settingsStore';
import { useSpotsStore } from '@/stores/spotsStore';
import { makeStyles, plate, spacing, THEME_GROUPS, THEMES, themeById, useTheme } from '@/theme';

/** Settings › Look: the look in use (or being tried on), opening the Looks screen with every look. */
function LookRow() {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const e = useEntitlements();
  const look = useSettingsStore((s) => s.look);
  const previewing = usePurchaseStore((s) => s.preview?.look ?? null);
  const def = themeById(previewing ?? ownedLook(look, e));
  const group = THEME_GROUPS.find((g) => g.themes.some((d) => d.id === def.id));
  const owned = e.plus ? 'Every pack is yours.' : e.packs.length ? `You own ${e.packs.length} of 7 packs.` : 'Tap to browse and try them on.';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Look: ${def.name}, ${group?.name ?? ''}`}
      accessibilityHint="Opens every look"
      onPress={() => router.push('/looks')}
      style={({ pressed }) => pressed && { opacity: 0.85 }}>
      <Card style={styles.lookRow}>
        <MiniWheel def={def} scheme={scheme} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {previewing ? `Trying ${def.name}` : def.name}
          </Text>
          <Text style={styles.rowHint} numberOfLines={2}>
            {group?.name}. {THEMES.length} looks in {THEME_GROUPS.length} groups. {owned}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Card>
    </Pressable>
  );
}

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const styles = useStyles();
  const tabClearance = useTabBarClearance();
  const layout = useAdaptiveLayout();
  const { colors } = useTheme();
  const settings = useSettingsStore();
  useAppIconOnLeave();
  useEndPreviewOnLeave();
  const { spots, addSpots, resetLearning, clearAll } = useSpotsStore();
  const missingStarters = missingStarterSpots(spots);
  const historyCount = useHistoryStore((s) => s.entries.length);
  const clearHistory = useHistoryStore((s) => s.clear);
  const presets = usePresetsStore((s) => s.presets);
  const presetCount = presets.length;
  const widgetPreset = widgetPresetOf(presets, settings.widgetPreset);
  const track = { true: colors.primary, false: colors.border };
  const location = useLocationStore();
  const checkLocation = useLocationStore((s) => s.check);
  useEffect(() => {
    checkLocation();
  }, [checkLocation]);
  const locationHint =
    location.status === 'granted'
      ? 'On while using the app. Used for distances and new places nearby, never stored off this phone.'
      : location.status === 'denied'
        ? 'Off. Distance filters and new places nearby need it.'
        : 'Not asked yet. Asked the first time you use distances or new places nearby.';

  const looks = (
    <>
      <SectionTitle>Look</SectionTitle>
      <LookRow />

      <SectionTitle>Appearance</SectionTitle>
      <Segmented<ThemePreference>
        options={[
          { key: 'system', label: 'System' },
          { key: 'light', label: 'Light' },
          { key: 'dark', label: 'Dark' },
        ]}
        value={settings.theme}
        onChange={(theme) => settings.set({ theme })}
      />
    </>
  );

  const rest = (
    <>
      <SectionTitle>The wheel</SectionTitle>
      <Card style={styles.card}>
        <Row title="Sound" hint="Ticks while spinning, a ding when it lands">
          <Switch
            value={settings.sound}
            onValueChange={(sound) => settings.set({ sound })}
            trackColor={track}
            accessibilityLabel="Sound"
          />
        </Row>
        <Row title="Haptics" hint="Feel every slice go by">
          <Switch
            value={settings.haptics}
            onValueChange={(h) => {
              settings.set({ haptics: h });
              haptic.select();
            }}
            trackColor={track}
            accessibilityLabel="Haptics"
          />
        </Row>
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.rowTitle}>Spin length</Text>
          <Segmented<SpinLength>
            options={[
              { key: 'normal', label: 'Normal' },
              { key: 'dramatic', label: 'Dramatic' },
            ]}
            value={settings.spinLength}
            onChange={(spinLength) => settings.set({ spinLength })}
          />
        </View>
      </Card>

      <SectionTitle>{'Maps & distance'}</SectionTitle>
      <Card style={styles.card}>
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.rowTitle}>Distance units</Text>
          <Segmented<Units>
            options={[
              { key: 'km', label: 'Kilometers' },
              { key: 'mi', label: 'Miles' },
            ]}
            value={settings.units}
            onChange={(units) => settings.set({ units })}
          />
        </View>
        {placesAvailable ? (
          <Row title="Surprise me" hint="Add 1–2 new places nearby to every wheel">
            <Switch
              value={settings.surprise}
              onValueChange={(surprise) => settings.set({ surprise })}
              trackColor={track}
              accessibilityLabel="Surprise me"
            />
          </Row>
        ) : null}
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.rowTitle}>Location</Text>
          <Text style={styles.rowHint}>{locationHint}</Text>
          {location.status === 'granted' ? null : location.status === 'denied' && !location.canAsk ? (
            <Button
              title="Open iPhone Settings"
              variant="secondary"
              icon="settings-outline"
              onPress={() => Linking.openSettings()}
            />
          ) : (
            <Button title="Allow location" variant="secondary" icon="navigate-outline" onPress={() => location.locate()} />
          )}
        </View>
      </Card>

      <SectionTitle>Deciding</SectionTitle>
      <Card style={styles.card}>
        <Text style={styles.rowHint}>
          {presetCount} presets. Tap one in the Presets mode on the Spin tab to filter the wheel in one go.
        </Text>
        <Button title="Manage presets" variant="secondary" icon="bookmark-outline" onPress={() => router.push('/presets')} />
      </Card>

      {Platform.OS === 'ios' ? (
        <>
          <SectionTitle>{'Siri & widget'}</SectionTitle>
          <Card style={styles.card}>
            <View style={{ gap: spacing.sm }}>
              <Text style={styles.rowTitle}>Usual spin</Text>
              <Text style={styles.rowHint}>What the widget’s Spin button and “Hey Siri, spin Nomwheel” do.</Text>
              <ChipRow>
                <Chip
                  label="Quick spin"
                  emoji="⚡"
                  selected={!presets.some((p) => p.id === settings.usualSpin)}
                  onPress={() => settings.set({ usualSpin: 'quick' })}
                />
                {presets.map((p) => (
                  <Chip
                    key={p.id}
                    label={p.name}
                    emoji={p.emoji}
                    selected={settings.usualSpin === p.id}
                    onPress={() => settings.set({ usualSpin: p.id })}
                  />
                ))}
              </ChipRow>
            </View>
            <View style={{ gap: spacing.sm }}>
              <Text style={styles.rowTitle}>Widget preset</Text>
              <Text style={styles.rowHint}>The second button on the medium widget.</Text>
              <ChipRow>
                {presets.map((p) => (
                  <Chip
                    key={p.id}
                    label={p.name}
                    emoji={p.emoji}
                    selected={widgetPreset?.id === p.id}
                    onPress={() => settings.set({ widgetPreset: p.id })}
                  />
                ))}
              </ChipRow>
            </View>
            <Button title="Siri & widget tips" variant="secondary" icon="mic-outline" onPress={() => router.push('/siri')} />
          </Card>
        </>
      ) : null}

      <SectionTitle>Your data</SectionTitle>
      <Card style={styles.card}>
        <Text style={styles.rowHint}>
          {spots.length} spots and {historyCount} past {historyCount === 1 ? 'pick' : 'picks'}, stored only on this
          phone. Nothing is uploaded anywhere.
        </Text>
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
        <Button
          title="Reset learned odds"
          variant="secondary"
          icon="refresh"
          onPress={() =>
            Alert.alert(
              'Reset learned odds?',
              'Rejected spots slowly get rarer and picked ones recover. This puts every spot back to an equal slice. Pick counts and History stay.',
              [
              { text: 'Cancel', style: 'cancel' },
                { text: 'Reset', onPress: resetLearning },
              ],
            )
          }
        />
        <Button
          title="Clear history"
          variant="danger"
          icon="time-outline"
          disabled={historyCount === 0}
          onPress={() => {
            haptic.warning();
            Alert.alert(`Clear all ${historyCount} past picks?`, 'Learned odds stay as they are. This can’t be undone.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Clear history', style: 'destructive', onPress: clearHistory },
            ]);
          }}
        />
        <Button
          title="Delete all spots"
          variant="danger"
          icon="trash-outline"
          disabled={spots.length === 0}
          onPress={() => {
            haptic.warning();
            Alert.alert(`Delete all ${spots.length} spots?`, 'This can’t be undone.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete all', style: 'destructive', onPress: clearAll },
            ]);
          }}
        />
      </Card>

      <SectionTitle>About</SectionTitle>
      <Card style={styles.card}>
        <Button title="Show the intro again" variant="secondary" icon="sparkles-outline" onPress={() => router.push('/onboarding')} />
        <Button title="Privacy policy" variant="secondary" icon="shield-checkmark-outline" onPress={() => Linking.openURL(PRIVACY_URL)} />
        <Button title="Help and support" variant="secondary" icon="help-circle-outline" onPress={() => Linking.openURL(SUPPORT_URL)} />
      </Card>

      <Text style={styles.footer}>
        Nomwheel {Constants.expoConfig?.version ?? ''} · made for two 🍽️
      </Text>
    </>
  );

  const title = <ScreenTitle title="Settings" />;

  return (
    <View style={styles.root}>
      <ScreenArt />
      {/* Open: looks on the left (or up top), everything else on the right (or below the fold). */}
      <FoldPanes
        layout={layout}
        compact={
          <>
            {title}
            <PreviewBar />
            <PaneScroll bottom={tabClearance}>
              {looks}
              {rest}
            </PaneScroll>
          </>
        }
        first={
          <>
            {title}
            <PreviewBar />
            <PaneScroll bottom={layout.kind === 'sideBySide' ? layout.insets.bottom + spacing.lg : FOLD_PAD}>{looks}</PaneScroll>
          </>
        }
        second={
          <PaneScroll top={layout.kind === 'sideBySide' ? layout.insets.top : FOLD_PAD - spacing.lg} bottom={tabClearance}>
            {rest}
          </PaneScroll>
        }
      />
    </View>
  );
}

function PaneScroll({ top = 0, bottom, children }: { top?: number; bottom: number; children: ReactNode }) {
  const styles = useStyles();
  return (
    <ScrollView
      contentContainerStyle={[styles.content, usePanePadding(), { paddingTop: top, paddingBottom: bottom }]}
      contentInsetAdjustmentBehavior="automatic">
      {children}
    </ScrollView>
  );
}

const useStyles = makeStyles((c, t) => ({
  root: { flex: 1, backgroundColor: c.background },
  content: { paddingBottom: spacing.xxl },
  card: { gap: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowTitle: { fontSize: 16, fontWeight: '700', color: c.text },
  rowHint: { fontSize: 13, color: c.textMuted, marginTop: 2, lineHeight: 18 },
  lookRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  footer: { textAlign: 'center', color: c.textMuted, fontSize: 13, marginTop: spacing.xxl, ...plate(t) },
}));
