import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Text } from 'react-native';

import { SpotForm } from '@/components/SpotForm';
import { Card, EmptyState } from '@/components/ui';
import { spotStatsLine } from '@/domain/history';
import { haptic } from '@/lib/haptics';
import { useSpot, useSpotsStore } from '@/stores/spotsStore';
import { makeStyles, spacing } from '@/theme';

export default function EditSpotScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const spot = useSpot(id);
  const updateSpot = useSpotsStore((s) => s.updateSpot);
  const removeSpot = useSpotsStore((s) => s.removeSpot);
  const styles = useStyles();

  if (!spot) {
    return <EmptyState emoji="🤷" title="Spot not found" body="It may have been deleted." />;
  }

  return (
    <SpotForm
      header={
        <Card style={styles.stats}>
          <Text style={styles.statsLine}>{spotStatsLine(spot)}</Text>
          <Text style={styles.odds}>
            Odds on the wheel: ×{spot.learnedWeight.toFixed(2)}
            {spot.learnedWeight < 1 ? ' (rejected a lot lately)' : spot.learnedWeight > 1 ? ' (a regular)' : ' (neutral)'}
          </Text>
        </Card>
      }
      initial={spot}
      submitLabel="Save changes"
      onSubmit={(input) => {
        updateSpot(spot.id, input);
        haptic.success();
        router.back();
      }}
      onDelete={() => {
        haptic.warning();
        Alert.alert(`Delete ${spot.name}?`, 'It will be removed from your wheel. This can’t be undone.', [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => {
              router.back();
              removeSpot(spot.id);
            },
          },
        ]);
      }}
    />
  );
}

const useStyles = makeStyles((c) => ({
  stats: { gap: spacing.xs },
  statsLine: { fontSize: 15, fontWeight: '700', color: c.text },
  odds: { fontSize: 13, color: c.textMuted },
}));
