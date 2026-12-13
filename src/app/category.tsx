import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Ionicons from "@/components/Icon";

import { Button, EmptyState } from "@/components/ui";
import { CUISINES, cuisineLabel, spotEmoji } from "@/domain/catalog";
import { categoriesWithCounts, HOME_CATEGORY } from "@/domain/filters";
import { haptic } from "@/lib/haptics";
import { placesAvailable } from "@/lib/places";
import { useSessionStore } from "@/stores/sessionStore";
import { useSpotsStore } from "@/stores/spotsStore";
import { makeStyles, outlined, radius, spacing } from "@/theme";

/** She Picks, Wheel Picks (§3.4): choose categories, the wheel holds every saved spot in any of them. */
export default function CategoryScreen() {
  const styles = useStyles();
  const spots = useSpotsStore((s) => s.spots);
  const setCriteria = useSessionStore((s) => s.setCriteria);
  const insets = useSafeAreaInsets();
  // Reopening the sheet starts from tonight's picks.
  const [picked, setPicked] = useState<string[]>(() => {
    const { criteria } = useSessionStore.getState();
    return criteria.kind === "category" ? criteria.categories : [];
  });
  const toggle = (category: string) => {
    haptic.select();
    setPicked((p) =>
      p.includes(category) ? p.filter((c) => c !== category) : [...p, category],
    );
  };
  // Saved categories first. With Maps, every other cuisine too: nearby places fill the wheel.
  const categories = useMemo(() => {
    const mine = categoriesWithCounts(spots);
    if (!placesAvailable) return mine;
    const have = new Set(mine.map((c) => c.category));
    const rest = CUISINES.filter((c) => !have.has(c.key)).map((c) => ({ category: c.key, count: 0 }));
    return [...mine, ...rest];
  }, [spots]);

  if (!categories.length) {
    return (
      <ScrollView
        style={styles.root}
        contentInsetAdjustmentBehavior="automatic"
      >
        <EmptyState
          emoji="🍜"
          title="No categories yet"
          body="Give your spots a cuisine (Thai, Tacos, Sushi…) and they show up here."
        />
      </ScrollView>
    );
  }

  return (
    <View style={styles.root}>
    <ScrollView
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={styles.lead}>
        She picks one or more categories, the wheel picks the spot. Every saved
        spot in them goes on the wheel, favorite or not.
        {placesAvailable
          ? " New places nearby (✨) fill in for any with nothing saved."
          : ""}
      </Text>
      <View style={styles.grid}>
        {categories.map(({ category, count }) => {
          const home = category === HOME_CATEGORY;
          const label = home ? "Stay in" : cuisineLabel(category);
          const selected = picked.includes(category);
          return (
            <Pressable
              key={category}
              onPress={() => toggle(category)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${label}, ${count ? `${count} ${count === 1 ? "spot" : "spots"}` : "new places nearby"}`}
              style={({ pressed }) => [
                styles.tile,
                selected && styles.tileSelected,
                pressed && { opacity: 0.8 },
              ]}
            >
              {selected ? (
                <Ionicons name="checkmark-circle" size={22} style={styles.check} />
              ) : null}
              <Text style={styles.emoji}>
                {home
                  ? "🏠"
                  : spotEmoji({ type: "cuisine", cuisines: [category] })}
              </Text>
              <Text style={styles.label} numberOfLines={1}>
                {label}
              </Text>
              <Text style={styles.count}>
                {count === 0
                  ? "✨ nearby"
                  : count === 1
                    ? "1 spot"
                    : `${count} spots`}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Button
          title={
            picked.length > 1
              ? `Use these ${picked.length}`
              : picked.length
                ? "Use this one"
                : "Pick at least one"
          }
          icon="checkmark"
          disabled={!picked.length}
          onPress={() => {
            haptic.success();
            setCriteria({ kind: "category", categories: picked });
            router.back();
          }}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  root: { flex: 1, backgroundColor: c.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  lead: {
    fontSize: 15,
    color: c.textMuted,
    lineHeight: 21,
    marginBottom: spacing.lg,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  tile: {
    width: "30.8%",
    aspectRatio: 0.95,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    ...outlined(t),
    padding: spacing.sm,
  },
  tileSelected: {
    borderColor: c.primary,
    borderWidth: 2,
    backgroundColor: c.primarySoft,
  },
  check: { position: "absolute", top: 6, right: 6, color: c.primaryInk },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  emoji: { fontSize: 34 },
  label: { fontSize: 15, fontWeight: "700", color: c.text },
  count: { fontSize: 12, color: c.textMuted, fontWeight: "600" },
}));
