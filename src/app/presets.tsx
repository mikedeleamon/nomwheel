import Ionicons from '@/components/Icon';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { answersSummary } from '@/domain/filters';
import { usePresetsStore } from '@/stores/presetsStore';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

/** Manage mood presets (§3.3): edit the built-ins or add your own. */
export default function PresetsScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const presets = usePresetsStore((s) => s.presets);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
      <Text style={styles.lead}>A preset fills in the questions with one tap. Use them from the Presets mode on the Spin tab.</Text>
      {presets.map((p) => (
        <Pressable
          key={p.id}
          onPress={() => router.push({ pathname: '/preset/[id]', params: { id: p.id } })}
          accessibilityRole="button"
          accessibilityLabel={`${p.name}, ${answersSummary(p.answers)}`}
          accessibilityHint="Opens the preset to edit"
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
          <View style={styles.emojiWrap}>
            <Text style={styles.emoji}>{p.emoji}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{p.name}</Text>
            <Text style={styles.sub} numberOfLines={2}>
              {answersSummary(p.answers)}
            </Text>
          </View>
          {p.builtIn ? <Text style={styles.tag}>Built-in</Text> : null}
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      ))}
      <Button
        title="New preset"
        icon="add"
        onPress={() => router.push({ pathname: '/preset/[id]', params: { id: 'new' } })}
        style={{ marginTop: spacing.md }}
      />
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.background },
  content: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  lead: { fontSize: 15, color: c.textMuted, lineHeight: 21, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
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
  name: { fontSize: 16, fontWeight: '700', color: c.text },
  sub: { fontSize: 13, color: c.textMuted, marginTop: 2 },
  tag: { fontSize: 11, fontWeight: '800', color: c.textMuted, textTransform: 'uppercase', letterSpacing: 0.4 },
}));
