import { useTabBarClearance } from '@/components/TabBar';
import Ionicons from '@/components/Icon';
import { router } from 'expo-router';
import { useMemo, type ReactNode } from 'react';
import { Pressable, ScrollView, SectionList, Text, View } from 'react-native';

import { ScreenTitle } from '@/components/Screen';
import { ScreenArt } from '@/components/ThemeDecor';
import { Button, Card, EmptyState, SectionTitle } from '@/components/ui';
import { cuisineLabel, spotEmoji } from '@/domain/catalog';
import { groupByDay, historyStats, type HistoryEntry } from '@/domain/history';
import { EmptyPanes, FOLD_PAD, FoldPanes, useAdaptiveLayout, usePanePadding } from '@/lib/layout';
import { useHistoryStore } from '@/stores/historyStore';
import { useSpotsStore } from '@/stores/spotsStore';
import { display, makeStyles, outlined, plate, radius, spacing, useTheme } from '@/theme';

const time = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

function rejectedLine(e: HistoryEntry): string {
  if (e.only) return 'Only option';
  const n = e.rejected.length;
  const base = n === 0 ? 'First spin' : `${n} ${n === 1 ? 'rejection' : 'rejections'}`;
  return e.final ? `${base} · Final spin 🔒` : base;
}

export default function HistoryScreen() {
  const styles = useStyles();
  const tabClearance = useTabBarClearance();
  const layout = useAdaptiveLayout();
  const entries = useHistoryStore((s) => s.entries);
  const spots = useSpotsStore((s) => s.spots);

  const stats = useMemo(() => historyStats(entries, spots), [entries, spots]);
  const sections = useMemo(
    () => groupByDay(entries).map((g) => ({ title: g.day, data: g.entries })),
    [entries],
  );

  if (!entries.length) {
    return (
      <View style={styles.root}>
        <ScreenArt />
        <EmptyPanes layout={layout} title={<ScreenTitle title="History" />}>
          <EmptyState
            emoji="🧾"
            title="No picks yet"
            body="Every time you hit “Let’s go” on a spin, it shows up here, along with your streaks and most-picked spots.">
            <Button title="Go spin" icon="aperture" onPress={() => router.navigate('/')} />
          </EmptyState>
        </EmptyPanes>
      </View>
    );
  }

  const statsBlock = (timeline: boolean) => (
    <View style={styles.statsBlock}>
      <View style={styles.tiles}>
        <Card style={styles.tile}>
          <Text style={styles.tileNum}>{stats.total}</Text>
          <Text style={styles.tileLabel}>{stats.total === 1 ? 'pick' : 'picks'}</Text>
        </Card>
        <Card style={styles.tile}>
          <Text style={styles.tileNum}>{stats.avgRejections.toFixed(1)}</Text>
          <Text style={styles.tileLabel}>rejections a night</Text>
        </Card>
      </View>

      {stats.mostPicked.length ? (
        <>
          <SectionTitle>Most picked</SectionTitle>
          <Card style={styles.statCard}>
            {stats.mostPicked.map((m, i) => (
              <View key={m.spotId} style={styles.statRow}>
                <Text style={styles.rank}>{i + 1}</Text>
                <Text style={styles.statName} numberOfLines={1}>
                  {m.name}
                </Text>
                <Text style={styles.statValue}>{m.count}×</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {stats.cuisinesThisMonth.length ? (
        <>
          <SectionTitle>This month</SectionTitle>
          <Card style={styles.statCard}>
            {stats.cuisinesThisMonth.map((c) => (
              <View key={c.cuisine} style={styles.statRow}>
                <Text style={styles.statName}>
                  {spotEmoji({ type: 'cuisine', cuisines: [c.cuisine] })} {cuisineLabel(c.cuisine)}
                </Text>
                <Text style={styles.statValue}>{c.count}× this month</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {stats.notInAWhile.length ? (
        <>
          <SectionTitle>Haven’t been in a while</SectionTitle>
          <Card style={styles.statCard}>
            {stats.notInAWhile.map(({ spot, days }) => (
              <View key={spot.id} style={styles.statRow}>
                <Text style={styles.statName} numberOfLines={1}>
                  {spotEmoji(spot)} {spot.name}
                </Text>
                <Text style={styles.statValue}>{days} days</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {timeline ? <SectionTitle>Timeline</SectionTitle> : null}
    </View>
  );

  const title = <ScreenTitle title="History" subtitle={`${stats.total} ${stats.total === 1 ? 'decision' : 'decisions'} made`} />;

  const timeline = (header: ReactNode, top: number) => (
    <Timeline sections={sections} header={header} top={top} bottom={tabClearance} />
  );

  return (
    <View style={styles.root}>
      <ScreenArt />
      {/* Open: stats on the left (or up top), the timeline on the right (or below the fold). */}
      <FoldPanes
        layout={layout}
        compact={
          <>
            {title}
            {timeline(statsBlock(true), 0)}
          </>
        }
        first={
          <>
            {title}
            <PaneScroll bottom={layout.kind === 'sideBySide' ? layout.insets.bottom + spacing.lg : FOLD_PAD}>
              {statsBlock(false)}
            </PaneScroll>
          </>
        }
        second={timeline(<SectionTitle>Timeline</SectionTitle>, layout.kind === 'sideBySide' ? layout.insets.top + spacing.lg : FOLD_PAD)}
      />
    </View>
  );
}

function PaneScroll({ bottom, children }: { bottom: number; children: ReactNode }) {
  return <ScrollView contentContainerStyle={[usePanePadding(), { paddingBottom: bottom }]}>{children}</ScrollView>;
}

function Timeline({
  sections,
  header,
  top,
  bottom,
}: {
  sections: { title: string; data: HistoryEntry[] }[];
  header: ReactNode;
  top: number;
  bottom: number;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const pad = usePanePadding();
  return (
    <SectionList
      contentInsetAdjustmentBehavior="automatic"
      sections={sections}
      keyExtractor={(e) => e.id}
      contentContainerStyle={[pad, { paddingTop: top, paddingBottom: bottom }]}
      ListHeaderComponent={<>{header}</>}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
      ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => router.push({ pathname: '/history/[id]', params: { id: item.id } })}
          accessibilityRole="button"
          accessibilityLabel={`${item.spotName}, ${time(item.at)}, ${item.modeLabel}, ${rejectedLine(item)}`}
          style={({ pressed }) => [styles.entry, pressed && { opacity: 0.85 }]}>
          <View style={styles.emojiWrap}>
            <Text style={styles.emoji}>{spotEmoji({ type: item.spotType, cuisines: item.cuisines })}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.entryName} numberOfLines={1}>
              {item.spotName}
            </Text>
            <Text style={styles.entrySub} numberOfLines={1}>
              {time(item.at)} · {item.modeLabel} · {rejectedLine(item)}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      )}
    />
  );
}

const useStyles = makeStyles((c, t) => ({
  root: { flex: 1, backgroundColor: c.background },
  statsBlock: { marginBottom: spacing.xs },
  tiles: { flexDirection: 'row', gap: spacing.md },
  tile: { flex: 1, alignItems: 'center', paddingVertical: spacing.lg },
  tileNum: { ...display(t, 30), color: c.primaryInk },
  tileLabel: { fontSize: 13, color: c.textMuted, fontWeight: '600', marginTop: 2 },
  statCard: { gap: spacing.md },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rank: { width: 18, fontSize: 15, fontWeight: '800', color: c.primaryInk },
  statName: { flex: 1, fontSize: 16, color: c.text },
  statValue: { fontSize: 14, fontWeight: '700', color: c.textMuted },
  day: {
    fontSize: 15,
    fontWeight: '800',
    color: c.text,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    ...plate(t, 'flex-start'),
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    ...outlined(t),
  },
  emojiWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
  entryName: { fontSize: 16, fontWeight: '700', color: c.text },
  entrySub: { fontSize: 13, color: c.textMuted, marginTop: 2 },
}));
