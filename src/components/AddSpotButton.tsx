import { router } from 'expo-router';
import { Pressable } from 'react-native';

import Ionicons from '@/components/Icon';
import { haptic } from '@/lib/haptics';
import { ADD_SPOT_ROUTE } from '@/lib/places';
import { lifted, makeStyles, outlined, radius, useTheme } from '@/theme';

/** The round "+" in a screen header. */
export function AddSpotButton({ disabled }: { disabled?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        haptic.light();
        router.push(ADD_SPOT_ROUTE);
      }}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel="Add a spot"
      style={({ pressed }) => [styles.button, disabled && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}>
      <Ionicons name="add" size={26} color={colors.primaryText} />
    </Pressable>
  );
}

const useStyles = makeStyles((c, t) => ({
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    ...(t.shape.line > 0 ? { ...outlined(t), ...lifted(t, 0.6) } : null),
  },
}));
