import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TitleBackdrop, TitleRule } from '@/components/ThemeDecor';
import { usePane } from '@/lib/layout';
import { display, makeStyles, overArt, spacing, type Theme } from '@/theme';

/** Large-title header used at the top of each tab, dressed in the theme's font and ornaments. */
export function ScreenTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  // Clear of the rail (Duo folded, or open in landscape) and of the fold when it's in a pane.
  const { pad } = usePane();
  return (
    <View>
      <TitleBackdrop />
      <View style={[styles.header, { paddingTop: insets.top + spacing.md, paddingLeft: pad.left, paddingRight: pad.right }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
      <TitleRule />
    </View>
  );
}

function titleEffect(c: Theme['colors'], t: Theme) {
  switch (t.type.titleEffect) {
    case 'hardShadow':
      return { color: c.primary, textShadowColor: c.shadow, textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0.1 };
    case 'glow':
      return { color: c.primary, textShadowColor: c.shadow, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 14 };
    default:
      // Over background art, a halo in the background color keeps the title crisp.
      return t.def.decor === 'squiggle' || t.def.decor === 'art'
        ? { color: c.text, textShadowColor: c.background, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 6 }
        : { color: c.text };
  }
}

const useStyles = makeStyles((c, t) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  title: { ...display(t, 36), letterSpacing: t.type.display ? 0 : -0.5, ...titleEffect(c, t) },
  subtitle: { fontSize: 15, fontWeight: '600', color: c.textMuted, marginTop: 2, ...overArt(t) },
}));
