import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

import Ionicons from '@/components/Icon';
import { haptic } from '@/lib/haptics';
import { display, lifted, makeStyles, outlined, radius, spacing, useTheme } from '@/theme';

/** The back button in a screen header, dressed like the app's chips instead of the system's glass pill. */
function HeaderBack({ label }: { label: string }) {
  const styles = useStyles();
  const theme = useTheme();
  const { colors, shape } = theme;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Back${label === 'Back' ? '' : ` to ${label}`}`}
      hitSlop={spacing.sm}
      onPress={() => {
        haptic.light();
        router.back();
      }}
      style={({ pressed }) => [
        styles.button,
        // Lifted looks press down into their shadow; the rest dim.
        pressed &&
          (shape.shadow > 0 && !shape.glow
            ? { transform: [{ translateX: 2 }, { translateY: 2 }], shadowOpacity: 0 }
            : { opacity: 0.8 }),
      ]}>
      <Ionicons name="chevron-back" size={18} color={colors.primaryInk} />
      <Text style={styles.label} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Screen options that swap the native back button for `HeaderBack`. iOS takes it as a header item,
 * the only way to drop the glass background iOS 26 draws behind it; Android takes `headerLeft`.
 */
export function headerBack(label: string) {
  const render = ({ canGoBack }: { canGoBack?: boolean }) => (canGoBack ? <HeaderBack label={label} /> : null);
  return {
    headerLeft: render,
    unstable_headerLeftItems: ({ canGoBack }: { canGoBack?: boolean }) =>
      canGoBack ? [{ type: 'custom' as const, element: <HeaderBack label={label} />, hidesSharedBackground: true }] : [],
  };
}

const useStyles = makeStyles((c, t) => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: 36,
    paddingLeft: spacing.sm,
    paddingRight: spacing.md + 2,
    borderRadius: radius.pill,
    backgroundColor: c.surface,
    ...outlined(t),
    ...lifted(t, 0.6),
  },
  label: { ...display(t, 15, '700'), color: c.primaryInk },
}));
