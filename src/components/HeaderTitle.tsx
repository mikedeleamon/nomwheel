import { Text } from 'react-native';

import { display, makeStyles } from '@/theme';

/**
 * A screen header's title in the look's display font. A component rather than `headerTitleStyle`,
 * which can't uppercase the title for the looks that are set in capitals.
 */
export function HeaderTitle({ children }: { children: string }) {
  const styles = useStyles();
  return (
    <Text style={styles.title} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.3}>
      {children}
    </Text>
  );
}

const useStyles = makeStyles((c, t) => ({
  title: { ...display(t, 18, '700'), color: c.primaryInk },
}));
