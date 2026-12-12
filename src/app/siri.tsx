import { Alert, Linking, ScrollView, Text, View } from 'react-native';

import { Button, Card, SectionTitle } from '@/components/ui';
import { widgetPresetOf } from '@/domain/launch';
import { usePresetsStore } from '@/stores/presetsStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { makeStyles, radius, spacing } from '@/theme';

async function openShortcuts() {
  for (const url of ['shortcuts://create-shortcut', 'shortcuts://']) {
    try {
      await Linking.openURL(url);
      return;
    } catch {
      // try the next one
    }
  }
  Alert.alert('Couldn’t open Shortcuts', 'Find the Shortcuts app on your Home Screen or in the App Library.');
}

function Steps({ steps }: { steps: string[] }) {
  const styles = useStyles();
  return (
    <View style={{ gap: spacing.md }}>
      {steps.map((s, i) => (
        <View key={s} style={styles.step}>
          <Text style={styles.stepNumber}>{i + 1}</Text>
          <Text style={styles.stepText}>{s}</Text>
        </View>
      ))}
    </View>
  );
}

/** How to use Siri, the "where are we eating?" Shortcut, and the widget (§3.9, §3.10). */
export default function SiriScreen() {
  const styles = useStyles();
  const presets = usePresetsStore((s) => s.presets);
  const usualSpin = useSettingsStore((s) => s.usualSpin);
  const widgetPreset = useSettingsStore((s) => s.widgetPreset);
  const usual = presets.find((p) => p.id === usualSpin);
  const example = presets[0]?.name ?? 'Date night';
  const button = widgetPresetOf(presets, widgetPreset);

  return (
    <ScrollView contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
      <SectionTitle>Just ask Siri</SectionTitle>
      <Card style={styles.card}>
        <Text style={styles.phrase}>“Hey Siri, spin Nomwheel”</Text>
        <Text style={styles.phrase}>“Hey Siri, where are we eating in Nomwheel?”</Text>
        <Text style={styles.phrase}>“Hey Siri, spin Nomwheel for {example}”</Text>
        <Text style={styles.note}>
          Nomwheel opens and spins {usual ? `your ${usual.name} wheel` : 'a Quick spin of your favorites'}. Change
          that under Siri & widget in Settings. Apple needs the app name in these phrases.
        </Text>
      </Card>

      <SectionTitle>{'Make it “Hey Siri, where are we eating?”'}</SectionTitle>
      <Card style={styles.card}>
        <Steps
          steps={[
            'Open the Shortcuts app and tap + to make a new shortcut.',
            'Tap Add Action (or search actions), type “Nomwheel” and pick “Spin the wheel”.',
            'Tap the name at the top, choose Rename, and call it “Where are we eating”.',
            'Tap Done. Now say “Hey Siri, where are we eating?”',
          ]}
        />
        <Button title="Open Shortcuts" icon="open-outline" onPress={openShortcuts} />
        <Text style={styles.note}>
          Tap the shortcut’s Preset field to spin a preset instead, like “{example}”.
        </Text>
      </Card>

      <SectionTitle>Home Screen widget</SectionTitle>
      <Card style={styles.card}>
        <Steps
          steps={[
            'Touch and hold an empty spot on your Home Screen until the apps jiggle.',
            'Tap Edit, then Add Widget, and search for Nomwheel.',
            'Pick small or medium and tap Add Widget.',
          ]}
        />
        <Text style={styles.note}>
          Small: one tap spins. Medium: your last pick, a Spin button and a {button ? `${button.name} ` : ''}preset
          button.
        </Text>
      </Card>
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  card: { gap: spacing.md },
  phrase: { fontSize: 17, fontWeight: '700', color: c.text },
  note: { fontSize: 14, color: c.textMuted, lineHeight: 20 },
  step: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: c.primarySoft,
    color: c.primaryInk,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 26,
    fontSize: 14,
  },
  stepText: { flex: 1, fontSize: 16, color: c.text, lineHeight: 22 },
}));
