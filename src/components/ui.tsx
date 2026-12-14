import Ionicons from '@/components/Icon';
import type { ComponentProps, ReactNode } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { haptic } from '@/lib/haptics';
import { display, lifted, makeStyles, outlined, plate, radius, spacing, useTheme, type Theme } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// ---------- Button ----------

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useStyles();
  const theme = useTheme();
  const { colors } = theme;
  const fg =
    variant === 'primary' ? colors.primaryText : variant === 'danger' ? colors.danger : colors.primaryInk;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        haptic.light();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        styles[`button_${variant}`],
        disabled && { opacity: 0.45 },
        pressed && !disabled && pressedStyle(theme, variant === 'primary'),
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

/** Lifted buttons press down into their shadow; flat ones dim. */
function pressedStyle(t: Theme, isLifted: boolean): ViewStyle {
  if (isLifted && t.shape.shadow > 0 && !t.shape.glow) {
    const d = t.shape.shadow;
    return { transform: [{ translateX: d }, { translateY: d }], shadowOpacity: 0 };
  }
  return { opacity: 0.8 };
}

// ---------- Chip ----------

export function Chip({
  label,
  selected,
  onPress,
  emoji,
  leading,
  toggle,
  disabled,
  accessibilityLabel,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  emoji?: string;
  /** A small icon or spinner before the label. */
  leading?: ReactNode;
  /** An on/off switch drawn as a chip, rather than one choice among several. */
  toggle?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole={toggle ? 'switch' : 'button'}
      accessibilityState={toggle ? { checked: selected, disabled } : { selected, disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        !!leading && styles.chipWithLeading,
        selected && styles.chipSelected,
        pressed && { opacity: 0.8 },
        disabled && { opacity: 0.6 },
      ]}>
      {leading ? <View style={styles.chipLeading}>{leading}</View> : null}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]} maxFontSizeMultiplier={1.6}>
        {emoji ? `${emoji} ` : ''}
        {label}
      </Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  const styles = useStyles();
  return <View style={styles.chipRow}>{children}</View>;
}

// ---------- Segmented control ----------

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) haptic.select();
              onChange(o.key);
            }}
            style={[styles.segment, selected && styles.segmentSelected]}>
            <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------- Text field ----------

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Input(props: TextInputProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <TextInput
      placeholderTextColor={colors.textMuted}
      selectionColor={colors.primaryInk}
      {...props}
      style={[styles.input, props.multiline && styles.inputMultiline, props.style]}
    />
  );
}

// ---------- Layout bits ----------

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  const styles = useStyles();
  return (
    <Text style={styles.sectionTitle} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function EmptyState({
  emoji,
  title,
  body,
  children,
}: {
  emoji: string;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyEmoji} accessible={false} importantForAccessibility="no-hide-descendants">
        {emoji}
      </Text>
      <Text style={styles.emptyTitle} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {children ? <View style={styles.emptyActions}>{children}</View> : null}
    </View>
  );
}

const useStyles = makeStyles((c, t) => {
  const bold = t.shape.line > 0;
  return {
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      minHeight: 52,
      paddingHorizontal: spacing.xl,
      borderRadius: bold ? radius.lg : radius.pill,
    },
    button_primary: { backgroundColor: c.primary, ...(bold ? outlined(t) : null), ...lifted(t) },
    button_secondary: { backgroundColor: c.primarySoft, ...(bold ? outlined(t) : null) },
    button_ghost: { backgroundColor: 'transparent' },
    button_danger: { backgroundColor: 'transparent', borderWidth: bold ? t.shape.line : 1, borderColor: c.danger },
    buttonText: display(t, 17, '700'),

    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: {
      paddingHorizontal: spacing.md + 2,
      paddingVertical: spacing.sm,
      borderRadius: radius.pill,
      backgroundColor: c.surface,
      ...outlined(t),
    },
    chipWithLeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
    // A fixed box, so swapping the icon for a spinner doesn't resize the chip.
    chipLeading: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
    chipSelected: { backgroundColor: c.primary, ...(bold ? lifted(t, 0.6) : { borderColor: c.primary }) },
    chipText: { fontSize: 14, fontWeight: '600', color: c.text },
    chipTextSelected: { color: c.primaryText, fontWeight: '700' },

    segmented: {
      flexDirection: 'row',
      backgroundColor: c.surfaceAlt,
      borderRadius: radius.md,
      padding: 3,
      ...(bold ? outlined(t) : null),
    },
    segment: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.sm },
    segmentSelected: bold
      ? { backgroundColor: c.primary }
      : {
          backgroundColor: c.surface,
          shadowColor: '#000',
          shadowOpacity: 0.08,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 1 },
        },
    segmentText: { fontSize: 14, fontWeight: '600', color: c.textMuted },
    segmentTextSelected: { color: bold ? c.primaryText : c.text, fontWeight: '700' },

    field: { gap: spacing.sm },
    label: { fontSize: 13, fontWeight: '700', color: c.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
    hint: { fontSize: 13, color: c.textMuted },
    input: {
      backgroundColor: c.surface,
      ...outlined(t),
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      fontSize: 16,
      color: c.text,
    },
    inputMultiline: { minHeight: 88, textAlignVertical: 'top' },

    card: {
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
      ...outlined(t),
      ...(bold ? lifted(t, 0.75) : null),
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: c.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: spacing.sm,
      marginTop: spacing.lg,
      ...plate(t, 'flex-start'),
    },

    empty: { alignItems: 'center', paddingVertical: spacing.xxl * 1.5, paddingHorizontal: spacing.xl, gap: spacing.sm },
    emptyEmoji: { fontSize: 56, marginBottom: spacing.sm },
    emptyTitle: { ...display(t, 22), color: c.text, textAlign: 'center' },
    emptyBody: { fontSize: 15, color: c.textMuted, textAlign: 'center', lineHeight: 21 },
    emptyActions: { marginTop: spacing.lg, gap: spacing.sm, alignSelf: 'stretch' },
  };
});
