import Ionicons from '@/components/Icon';
import { Pressable, Text, View } from 'react-native';

import { cuisineLabel, MODES, priceLabel, spotEmoji } from '@/domain/catalog';
import { formatDistance, spotDistance } from '@/domain/geo';
import type { Spot } from '@/domain/types';
import { haptic } from '@/lib/haptics';
import { useHere } from '@/stores/locationStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

export function spotSubtitle(spot: Spot): string {
  const parts: string[] = [];
  if (spot.cuisines.length) parts.push(spot.cuisines.map(cuisineLabel).join(', '));
  if (spot.price) parts.push(priceLabel(spot.price));
  const modes = MODES.filter((m) => spot.modes.includes(m.key) && m.key !== 'home').map((m) => m.label);
  if (modes.length) parts.push(modes.join(' / '));
  if (!parts.length) parts.push(spot.type === 'home' ? 'At home' : spot.type === 'cuisine' ? 'Cuisine' : 'Place');
  return parts.join(' · ');
}

export function SpotRow({
  spot,
  onPress,
  onToggleFavorite,
}: {
  spot: Spot;
  onPress: () => void;
  onToggleFavorite: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const here = useHere();
  const units = useSettingsStore((s) => s.units);
  const meters = spotDistance(here, spot);
  const subtitle = [meters != null ? formatDistance(meters, units) : null, spotSubtitle(spot)].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${spot.name}, ${subtitle}`}
      accessibilityHint="Opens the spot to edit"
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
      <View style={styles.emojiWrap}>
        <Text style={styles.emoji}>{spotEmoji(spot)}</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {spot.name}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <Pressable
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={spot.favorite ? `Remove ${spot.name} from favorites` : `Add ${spot.name} to favorites`}
        onPress={() => {
          haptic.select();
          onToggleFavorite();
        }}>
        <Ionicons
          name={spot.favorite ? 'star' : 'star-outline'}
          size={22}
          color={spot.favorite ? colors.star : colors.textMuted}
        />
      </Pressable>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: c.border,
  },
  emojiWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
  body: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '700', color: c.text },
  sub: { fontSize: 13, color: c.textMuted },
}));
