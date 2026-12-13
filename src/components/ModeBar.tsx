import Ionicons from '@/components/Icon';
import { Pressable, Text, View } from 'react-native';

import type { IconName } from '@/components/ui';
import { haptic } from '@/lib/haptics';
import { display, lifted, makeStyles, outlined, radius, spacing, useTheme } from '@/theme';

export type SpinMode = 'quick' | 'questionnaire' | 'preset' | 'category';

const MODES: { key: SpinMode; label: string; icon: IconName; hint: string }[] = [
  { key: 'quick', label: 'Quick', icon: 'flash', hint: 'All your favorites, no questions' },
  { key: 'questionnaire', label: 'Questions', icon: 'list', hint: 'Answer a few questions to filter the wheel' },
  { key: 'preset', label: 'Presets', icon: 'bookmark', hint: 'One tap: Date night, Lazy Sunday, and more' },
  { key: 'category', label: 'She picks', icon: 'heart', hint: 'Pick categories, the wheel picks the spot' },
];

/** The four ways to build tonight's wheel. */
export function ModeBar({
  value,
  onSelect,
  disabled,
}: {
  value: SpinMode;
  onSelect: (mode: SpinMode) => void;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {MODES.map((m) => {
        const selected = m.key === value;
        return (
          <Pressable
            key={m.key}
            disabled={disabled}
            accessibilityRole="tab"
            accessibilityState={{ selected, disabled }}
            accessibilityLabel={m.label}
            accessibilityHint={m.hint}
            onPress={() => {
              haptic.select();
              onSelect(m.key);
            }}
            style={({ pressed }) => [
              styles.tile,
              selected && styles.tileSelected,
              (pressed || disabled) && { opacity: disabled ? 0.5 : 0.8 },
            ]}>
            <Ionicons name={m.icon} size={20} color={selected ? colors.primaryText : colors.primaryInk} />
            <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.3}>
              {m.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  bar: { flexDirection: 'row', gap: spacing.sm },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: c.surface,
    ...outlined(t),
  },
  tileSelected: { backgroundColor: c.primary, ...(t.shape.line > 0 ? lifted(t, 0.75) : { borderColor: c.primary }) },
  label: { ...display(t, 12, '700'), color: c.text },
  labelSelected: { color: c.primaryText },
}));
