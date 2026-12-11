import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Switch, Text, View } from 'react-native';

import { CUISINES, MODES, PRICES, priceLabel, SPOT_TYPES } from '@/domain/catalog';
import type { Mode, SpotInput, SpotType } from '@/domain/types';
import { makeStyles, spacing, useTheme } from '@/theme';

import { Button, Chip, ChipRow, Field, Input, Segmented } from './ui';

const EMPTY: SpotInput = {
  name: '',
  type: 'place',
  cuisines: [],
  modes: ['dineIn', 'takeout'],
  favorite: true,
};

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function SpotForm({
  initial,
  submitLabel,
  onSubmit,
  onDelete,
  header,
}: {
  header?: ReactNode;
  initial?: SpotInput;
  submitLabel: string;
  onSubmit: (input: SpotInput) => void;
  onDelete?: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [form, setForm] = useState<SpotInput>(initial ?? EMPTY);
  const set = (patch: Partial<SpotInput>) => setForm((f) => ({ ...f, ...patch }));

  const setType = (type: SpotType) => {
    // Sensible mode defaults when switching type.
    if (type === 'home') set({ type, modes: ['home'], price: undefined, address: undefined, phone: undefined, url: undefined });
    else set({ type, modes: form.modes.filter((m) => m !== 'home').length ? form.modes.filter((m) => m !== 'home') : ['dineIn', 'takeout'] });
  };

  const canSave = form.name.trim().length > 0;
  const isPlace = form.type === 'place';
  const isHome = form.type === 'home';
  const modeOptions = MODES.filter((m) => (isHome ? m.key === 'home' : m.key !== 'home'));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic">
        {header}
        <Field label="Name">
          <Input
            value={form.name}
            onChangeText={(name) => set({ name })}
            placeholder={isHome ? 'e.g. Taco Tuesday at home' : isPlace ? 'e.g. Lucia’s Trattoria' : 'e.g. Thai'}
            autoFocus={!initial}
            returnKeyType="done"
            accessibilityLabel="Spot name"
          />
        </Field>

        <Field label="Type" hint={SPOT_TYPES.find((t) => t.key === form.type)?.hint}>
          <Segmented
            options={SPOT_TYPES.map((t) => ({ key: t.key, label: `${t.emoji} ${t.label}` }))}
            value={form.type}
            onChange={setType}
          />
        </Field>

        <Field label="Cuisine">
          <ChipRow>
            {CUISINES.map((c) => (
              <Chip
                key={c.key}
                label={c.label}
                emoji={c.emoji}
                selected={form.cuisines.includes(c.key)}
                onPress={() => set({ cuisines: toggle(form.cuisines, c.key) })}
              />
            ))}
          </ChipRow>
        </Field>

        {!isHome && (
          <Field label="Price">
            <ChipRow>
              {PRICES.map((p) => (
                <Chip
                  key={p}
                  label={priceLabel(p)}
                  selected={form.price === p}
                  onPress={() => set({ price: form.price === p ? undefined : p })}
                />
              ))}
            </ChipRow>
          </Field>
        )}

        {!isHome && (
          <Field label="How we eat it">
            <ChipRow>
              {modeOptions.map((m) => (
                <Chip
                  key={m.key}
                  label={m.label}
                  selected={form.modes.includes(m.key)}
                  onPress={() => set({ modes: toggle<Mode>(form.modes, m.key) })}
                />
              ))}
            </ChipRow>
          </Field>
        )}

        {isPlace && (
          <>
            <Field label="Address" hint="Adding from Apple Maps fills this in. Typed addresses aren’t used for distances.">
              <Input
                value={form.address ?? ''}
                onChangeText={(address) => set({ address })}
                placeholder="123 Main St"
                accessibilityLabel="Address"
              />
            </Field>
            <Field label="Phone">
              <Input
                value={form.phone ?? ''}
                onChangeText={(phone) => set({ phone })}
                placeholder="(555) 555-5555"
                keyboardType="phone-pad"
                accessibilityLabel="Phone"
              />
            </Field>
            <Field label="Website">
              <Input
                value={form.url ?? ''}
                onChangeText={(url) => set({ url })}
                placeholder="https://"
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel="Website"
              />
            </Field>
          </>
        )}

        <Field label="Notes">
          <Input
            value={form.notes ?? ''}
            onChangeText={(notes) => set({ notes })}
            placeholder="Get the spicy rigatoni"
            multiline
            accessibilityLabel="Notes"
          />
        </Field>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.switchTitle}>Favorite</Text>
            <Text style={styles.switchHint}>Favorites go on the Quick Spin wheel.</Text>
          </View>
          <Switch
            value={form.favorite}
            onValueChange={(favorite) => set({ favorite })}
            trackColor={{ true: colors.primary, false: colors.border }}
            accessibilityLabel="Favorite"
          />
        </View>

        <Button title={submitLabel} onPress={() => onSubmit(form)} disabled={!canSave} icon="checkmark" />
        {onDelete ? <Button title="Delete spot" variant="danger" icon="trash-outline" onPress={onDelete} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((c) => ({
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxl * 2 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchTitle: { fontSize: 16, fontWeight: '700', color: c.text },
  switchHint: { fontSize: 13, color: c.textMuted, marginTop: 2 },
}));
