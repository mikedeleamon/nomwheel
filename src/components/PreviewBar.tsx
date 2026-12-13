// Trying on a locked look: the whole app wears it while in Settings, or for one real spin (once per look).
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { usePane } from '@/lib/layout';
import { packOfLook, packProductId } from '@/domain/purchases';
import { usePurchaseStore, useDisplayPrice } from '@/stores/purchaseStore';
import { useSessionStore } from '@/stores/sessionStore';
import { lifted, makeStyles, outlined, radius, spacing, themeById, type ThemeId } from '@/theme';
import { PACKS, type PackId } from '@/theme/packs';

/** Open the purchase sheet over the current screen, keeping a preview alive while it's open. */
export function openPurchaseSheet(params: { look?: ThemeId; pack?: PackId } = {}) {
  usePurchaseStore.getState().updatePreview({ hold: true });
  router.push({ pathname: '/plus', params });
}

function usePreviewInfo(look: ThemeId | undefined) {
  const pack = look ? packOfLook(look) : undefined;
  const price = useDisplayPrice(pack ? packProductId(pack) : null);
  return { name: look ? themeById(look).name : '', packName: PACKS.find((p) => p.id === pack)?.name ?? '', price };
}

/** Settings: shown while browsing a locked look. */
export function PreviewBar() {
  const styles = useStyles();
  // Clear of the rail, and of the fold when it's in a pane.
  const { pad } = usePane();
  const preview = usePurchaseStore((s) => s.preview);
  const { name, packName, price } = usePreviewInfo(preview?.look);
  const tried = usePurchaseStore((s) => !!preview && s.tried.includes(preview.look));
  if (!preview || preview.mode !== 'browse') return null;
  return (
    <View style={[styles.bar, { marginLeft: pad.left, marginRight: pad.right }]} accessibilityLiveRegion="polite">
      <Text style={styles.title} numberOfLines={1}>
        Previewing {name}
      </Text>
      <Text style={styles.hint}>
        {tried ? 'You’ve had your free spin with this look. ' : ''}
        Part of {packName}, 6 looks for {price}. Changes your app icon too.
      </Text>
      <View style={styles.actions}>
        <Button title="Unlock" icon="lock-open" onPress={() => openPurchaseSheet({ look: preview.look })} style={styles.grow} />
        {tried ? null : (
          <Button
            title="Spin once"
            variant="secondary"
            icon="sync"
            style={styles.grow}
            onPress={() => {
              usePurchaseStore.getState().updatePreview({ mode: 'spin', spun: false });
              router.navigate('/');
            }}
          />
        )}
      </View>
      <Button title="Stop previewing" variant="ghost" onPress={() => usePurchaseStore.getState().endPreview()} />
    </View>
  );
}

/** Settings: a browse preview ends when you leave Settings, unless it's for the purchase sheet or a spin. */
export function useEndPreviewOnLeave() {
  useFocusEffect(
    useCallback(() => {
      usePurchaseStore.getState().updatePreview({ hold: false });
      return () => {
        const p = usePurchaseStore.getState().preview;
        if (p?.mode === 'browse' && !p.hold) usePurchaseStore.getState().endPreview();
      };
    }, []),
  );
}

/**
 * Spin tab: during a one-spin preview, mark it spun once a result shows; back on the wheel afterwards,
 * end the preview and offer the look.
 */
export function usePreviewSpin() {
  useEffect(
    () =>
      useSessionStore.subscribe((s, prev) => {
        const p = usePurchaseStore.getState().preview;
        if (s.result && !prev.result && p?.mode === 'spin') {
          // Also covers a one-slice wheel, which picks without spinning.
          usePurchaseStore.getState().spendPreviewSpin();
          usePurchaseStore.getState().updatePreview({ spun: true });
        }
      }),
    [],
  );
  useFocusEffect(
    useCallback(() => {
      const p = usePurchaseStore.getState().preview;
      if (p?.mode !== 'spin' || !p.spun) return;
      usePurchaseStore.getState().endPreview();
      // Let the result sheet finish closing first.
      const timer = setTimeout(() => router.push({ pathname: '/plus', params: { look: p.look } }), 400);
      return () => clearTimeout(timer);
    }, []),
  );
}

/** Spin tab: the reminder that this spin is a preview. */
export function SpinPreviewBar() {
  const styles = useStyles();
  const { pad } = usePane();
  const preview = usePurchaseStore((s) => s.preview);
  const { name } = usePreviewInfo(preview?.look);
  if (!preview || preview.mode !== 'spin') return null;
  return (
    <View style={[styles.bar, styles.row, { marginLeft: pad.left, marginRight: pad.right }]}>
      <Text style={[styles.hint, { flex: 1 }]}>
        Trying <Text style={styles.strong}>{name}</Text> for one spin.
      </Text>
      <Button title="End" variant="ghost" onPress={() => usePurchaseStore.getState().endPreview()} />
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  bar: {
    marginBottom: spacing.sm,
    padding: spacing.md,
    gap: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    ...outlined(t),
    ...lifted(t, 0.6),
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.xs },
  title: { fontSize: 17, fontWeight: '800', color: c.text },
  hint: { fontSize: 13, lineHeight: 18, color: c.textMuted },
  strong: { fontWeight: '700', color: c.text },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  grow: { flex: 1 },
}));
