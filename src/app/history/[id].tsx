import { router, useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, Text, View } from 'react-native';

import { Button, Card, EmptyState } from '@/components/ui';
import { cuisineLabel, spotEmoji } from '@/domain/catalog';
import { haptic } from '@/lib/haptics';
import { useHistoryEntry, useHistoryStore } from '@/stores/historyStore';
import { useSpot } from '@/stores/spotsStore';
import { makeStyles, spacing } from '@/theme';

/** One past decision: what won, how the wheel was built, and what got rejected first. */
export default function HistoryEntryScreen() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useHistoryEntry(id);
  const spot = useSpot(entry?.spotId);
  const remove = useHistoryStore((s) => s.remove);

  if (!entry) return <EmptyState emoji="🤷" title="Entry not found" body="It may have been deleted." />;

  const when = new Date(entry.at).toLocaleString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  // Count repeats: "Leftovers ×2".
  const rejectedCounts = entry.rejected.reduce<Map<string, number>>(
    (m, name) => m.set(name, (m.get(name) ?? 0) + 1),
    new Map(),
  );

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
      <View style={styles.hero}>
        <Text style={styles.emoji}>{spotEmoji({ type: entry.spotType, cuisines: entry.cuisines })}</Text>
        <Text style={styles.name} accessibilityRole="header">
          {entry.spotName}
        </Text>
        <Text style={styles.meta}>{when}</Text>
        {entry.cuisines.length ? <Text style={styles.meta}>{entry.cuisines.map(cuisineLabel).join(', ')}</Text> : null}
      </View>

      <Card style={styles.card}>
        <Row label="How" value={entry.modeLabel} />
        <Row
          label="Result"
          value={entry.only ? 'Only option on the wheel' : entry.final ? 'Won the Final Spin 🔒' : 'Accepted'}
        />
        <Row label="Rejected first" value={entry.rejected.length ? `${entry.rejected.length}` : 'Nothing'} />
        {[...rejectedCounts].map(([name, n]) => (
          <Text key={name} style={styles.rejected}>
            ✕ {name}
            {n > 1 ? ` ×${n}` : ''}
          </Text>
        ))}
      </Card>

      {spot ? (
        <Button
          title="Open spot"
          variant="secondary"
          icon="restaurant-outline"
          onPress={() => {
            router.back();
            router.push({ pathname: '/spot/[id]', params: { id: spot.id } });
          }}
        />
      ) : null}
      <Button
        title="Delete from history"
        variant="danger"
        icon="trash-outline"
        onPress={() => {
          haptic.warning();
          Alert.alert(
            'Delete this entry?',
            'It’s removed from History. Learned odds and the spot’s pick count stay as they are.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                  router.back();
                  remove(entry.id);
                },
              },
            ],
          );
        }}
      />
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  hero: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.lg },
  emoji: { fontSize: 56 },
  name: { fontSize: 28, fontWeight: '800', color: c.text, textAlign: 'center', marginTop: spacing.sm },
  meta: { fontSize: 15, color: c.textMuted, textAlign: 'center' },
  card: { gap: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  rowLabel: { fontSize: 15, color: c.textMuted },
  rowValue: { fontSize: 15, fontWeight: '700', color: c.text, flexShrink: 1, textAlign: 'right' },
  rejected: { fontSize: 15, color: c.text, paddingLeft: spacing.sm },
}));
