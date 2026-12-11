import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';

import { BudgetField, CravingField, DistanceField, ModesField, SourceField } from '@/components/AnswerFields';
import { Button, Chip, ChipRow, EmptyState, Field, Input } from '@/components/ui';
import { candidates, type QuestionnaireAnswers } from '@/domain/filters';
import { haptic } from '@/lib/haptics';
import { usePreset, usePresetsStore } from '@/stores/presetsStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useSpotsStore } from '@/stores/spotsStore';
import { makeStyles, spacing } from '@/theme';

const EMOJIS = ['🌙', '🛋️', '💸', '🎉', '❤️', '🔥', '🍕', '🍣', '🌮', '🍔', '🥗', '🍜', '☕', '🏠', '⭐', '🎬'];

/** Create (id = "new") or edit a preset. */
export default function PresetScreen() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const existing = usePreset(isNew ? undefined : id);
  const { addPreset, updatePreset, removePreset, restoreBuiltIn } = usePresetsStore();
  const spots = useSpotsStore((s) => s.spots);
  const presets = usePresetsStore((s) => s.presets);

  const [name, setName] = useState(existing?.name ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji ?? '⭐');
  const [answers, setAnswers] = useState<QuestionnaireAnswers>(existing?.answers ?? {});
  const patch = (p: Partial<QuestionnaireAnswers>) => setAnswers((a) => ({ ...a, ...p }));

  const count = useMemo(
    () => candidates(spots, { kind: 'questionnaire', answers }, presets).length,
    [spots, answers, presets],
  );

  if (!isNew && !existing) {
    return <EmptyState emoji="🤷" title="Preset not found" body="It may have been deleted." />;
  }

  const canSave = name.trim().length > 0;
  const save = () => {
    const input = { name: name.trim(), emoji, answers };
    if (isNew) addPreset(input);
    else updatePreset(id, input);
    haptic.success();
    router.back();
  };

  /** Drop a deleted preset from the Spin tab if it was in use. */
  const leaveIfActive = () => {
    const { criteria, setCriteria } = useSessionStore.getState();
    if (criteria.kind === 'preset' && criteria.presetId === id) setCriteria({ kind: 'quick' });
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: isNew ? 'New preset' : existing!.name }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic">
        <Field label="Name">
          <Input value={name} onChangeText={setName} placeholder="Payday treat" returnKeyType="done" maxLength={30} />
        </Field>
        <Field label="Icon">
          <ChipRow>
            {EMOJIS.map((e) => (
              <Chip key={e} label={e} selected={emoji === e} onPress={() => setEmoji(e)} />
            ))}
          </ChipRow>
        </Field>
        <Field label="How are we eating?">
          <ModesField answers={answers} onChange={patch} />
        </Field>
        <Field label="Budget">
          <BudgetField answers={answers} onChange={patch} />
        </Field>
        <Field label="How far?">
          <DistanceField answers={answers} onChange={patch} />
        </Field>
        <Field label="Craving">
          <CravingField answers={answers} onChange={patch} />
        </Field>
        <Field label="Where from?">
          <SourceField answers={answers} onChange={patch} />
        </Field>

        <Text style={styles.count}>
          Right now {count === 1 ? '1 spot matches' : `${count} spots match`} this preset.
        </Text>
        <Button title={isNew ? 'Add preset' : 'Save changes'} icon="checkmark" disabled={!canSave} onPress={save} />
        {existing?.builtIn ? (
          <Button
            title="Restore default"
            variant="secondary"
            icon="refresh"
            onPress={() => {
              restoreBuiltIn(id);
              haptic.success();
              router.back();
            }}
          />
        ) : null}
        {existing && !existing.builtIn ? (
          <Button
            title="Delete preset"
            variant="danger"
            icon="trash-outline"
            onPress={() => {
              haptic.warning();
              Alert.alert(`Delete ${existing.name}?`, 'This can’t be undone.', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => {
                    leaveIfActive();
                    router.back();
                    removePreset(id);
                  },
                },
              ]);
            }}
          />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.background },
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxl },
  count: { fontSize: 14, color: c.textMuted, textAlign: 'center' },
}));
