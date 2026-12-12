import { useEffect, useState } from 'react';
import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';

import { snapshot } from '../../modules/nomwheel-maps';
import { makeStyles, outlined, radius, spacing, useTheme } from '@/theme';

const HEIGHT = 170;

/**
 * A static Apple Maps picture of a spot with a pin, made on the device (MapKit snapshot, no key,
 * nothing sent anywhere by us). Tapping it runs `onPress` (directions). Renders nothing if MapKit
 * isn't available or the snapshot fails.
 */
export function MapPreview({
  latitude,
  longitude,
  label,
  onPress,
}: {
  latitude: number;
  longitude: number;
  label: string;
  onPress: () => void;
}) {
  const styles = useStyles();
  const { scheme, colors } = useTheme();
  const { width: screen } = useWindowDimensions();
  const width = Math.round(Math.min(screen - spacing.xl * 2, 480));
  const [uri, setUri] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    snapshot({ latitude, longitude, width, height: HEIGHT, dark: scheme === 'dark', pinColor: colors.primary })
      .then((u) => {
        if (!alive) return;
        if (u) setUri(u);
        else setFailed(true);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [latitude, longitude, width, scheme, colors.primary]);

  if (failed) return null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Map of ${label}`}
      accessibilityHint="Opens directions"
      style={({ pressed }) => [styles.frame, { width }, pressed && { opacity: 0.85 }]}>
      {uri ? (
        <Image source={{ uri }} style={{ width, height: HEIGHT }} accessibilityIgnoresInvertColors />
      ) : (
        <View style={[styles.placeholder, { width }]} />
      )}
      <View style={styles.tag}>
        <Text style={styles.tagText}>Directions ›</Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((c, t) => ({
  frame: {
    height: HEIGHT,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...outlined(t),
    backgroundColor: c.surfaceAlt,
  },
  placeholder: { height: HEIGHT, backgroundColor: c.surfaceAlt },
  tag: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: c.surface,
  },
  tagText: { fontSize: 13, fontWeight: '700', color: c.primaryInk },
}));
