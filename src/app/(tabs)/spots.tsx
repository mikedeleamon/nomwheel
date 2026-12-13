import { AddSpotButton } from '@/components/AddSpotButton';
import { useTabBarClearance } from '@/components/TabBar';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, View } from 'react-native';

import { ScreenTitle } from '@/components/Screen';
import { ScreenArt } from '@/components/ThemeDecor';
import { SpotRow } from '@/components/SpotRow';
import { Button, Chip, ChipRow, EmptyState, Input, Segmented } from '@/components/ui';
import { cuisineLabel, STARTER_HOME_SPOTS } from '@/domain/catalog';
import type { Spot } from '@/domain/types';
import { haptic } from '@/lib/haptics';
import { ADD_SPOT_ROUTE } from '@/lib/places';
import { useSpotsStore } from '@/stores/spotsStore';
import { spotDistance } from '@/domain/geo';
import { useHere } from '@/stores/locationStore';
import { EmptyPanes, FOLD_PAD, FoldPanes, useAdaptiveLayout, usePanePadding } from '@/lib/layout';
import { makeStyles, spacing } from '@/theme';

type Sort = 'az' | 'picked' | 'recent' | 'near';

const SORTERS: Record<Exclude<Sort, 'near'>, (a: Spot, b: Spot) => number> = {
  az: (a, b) => Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name),
  picked: (a, b) => b.timesPicked - a.timesPicked || a.name.localeCompare(b.name),
  // Most recently picked first; never-picked spots by when they were added.
  recent: (a, b) =>
    (b.lastPickedAt ?? '').localeCompare(a.lastPickedAt ?? '') || b.createdAt.localeCompare(a.createdAt),
};

type Filter = 'all' | 'favorites' | 'place' | 'cuisine' | 'home';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'favorites', label: '⭐ Favorites' },
  { key: 'place', label: '📍 Places' },
  { key: 'cuisine', label: '🍜 Cuisines' },
  { key: 'home', label: '🏠 Home' },
];

function matches(spot: Spot, filter: Filter, query: string): boolean {
  if (filter === 'favorites' && !spot.favorite) return false;
  if (filter !== 'all' && filter !== 'favorites' && spot.type !== filter) return false;
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    spot.name.toLowerCase().includes(q) ||
    spot.cuisines.some((c) => cuisineLabel(c).toLowerCase().includes(q)) ||
    (spot.notes?.toLowerCase().includes(q) ?? false)
  );
}

export default function SpotsScreen() {
  const styles = useStyles();
  const tabClearance = useTabBarClearance();
  const layout = useAdaptiveLayout();
  const spots = useSpotsStore((s) => s.spots);
  const toggleFavorite = useSpotsStore((s) => s.toggleFavorite);
  const addSpots = useSpotsStore((s) => s.addSpots);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('az');
  const here = useHere();

  const visible = useMemo(() => {
    // Nearest: spots with a location by distance, then the rest A–Z.
    const near = (a: Spot, b: Spot) =>
      (spotDistance(here, a) ?? Infinity) - (spotDistance(here, b) ?? Infinity) || SORTERS.az(a, b);
    return spots.filter((s) => matches(s, filter, query.trim())).sort(sort === 'near' ? near : SORTERS[sort]);
  }, [spots, filter, query, sort, here]);

  const favCount = spots.filter((s) => s.favorite).length;

  const title = (
    <ScreenTitle
      title="Spots"
      subtitle={spots.length ? `${spots.length} saved · ${favCount} on the wheel` : undefined}
      right={<AddSpotButton />}
    />
  );

  const empty = (
    <EmptyState
      emoji="🍽️"
      title="No spots yet"
      body="Add your favorite restaurants, cuisines, and stay-home options. They become slices on the wheel.">
      <Button title="Add a spot" icon="add" onPress={() => router.push(ADD_SPOT_ROUTE)} />
      <Button
        title="Add starter home options"
        variant="secondary"
        icon="home-outline"
        onPress={() => {
          addSpots(STARTER_HOME_SPOTS);
          haptic.success();
        }}
      />
    </EmptyState>
  );

  const controls = (
    <View style={styles.controls}>
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Search name, cuisine, notes"
        clearButtonMode="while-editing"
        returnKeyType="search"
        accessibilityLabel="Search spots"
      />
      <ChipRow>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </ChipRow>
      <Segmented<Sort>
        options={[
          { key: 'az', label: 'A–Z' },
          { key: 'picked', label: 'Most picked' },
          { key: 'recent', label: 'Recent' },
          ...(here ? [{ key: 'near' as const, label: 'Nearest' }] : []),
        ]}
        value={sort === 'near' && !here ? 'az' : sort}
        onChange={setSort}
      />
    </View>
  );

  const list = (header: ReactNode, top: number) => (
    <SpotList
      data={visible}
      header={header}
      top={top}
      bottom={tabClearance}
      onOpen={(id) => router.push({ pathname: '/spot/[id]', params: { id } })}
      onToggleFavorite={toggleFavorite}
    />
  );

  return (
    <View style={styles.root}>
      <ScreenArt />
      {spots.length === 0 ? (
        <EmptyPanes layout={layout} title={title}>
          {empty}
        </EmptyPanes>
      ) : (
        // Book (open, wide): search and filters stay put on the left, the list scrolls on the right.
        <FoldPanes
          layout={layout}
          compact={
            <>
              {title}
              {list(controls, 0)}
            </>
          }
          first={
            <>
              {title}
              <PaneBody>{controls}</PaneBody>
            </>
          }
          second={layout.kind === 'sideBySide' ? list(null, layout.insets.top + spacing.lg) : list(null, FOLD_PAD)}
        />
      )}
    </View>
  );
}

/** Side padding for the pane it's in. */
function PaneBody({ children }: { children: ReactNode }) {
  return <View style={usePanePadding()}>{children}</View>;
}

function SpotList({
  data,
  header,
  top,
  bottom,
  onOpen,
  onToggleFavorite,
}: {
  data: Spot[];
  header: ReactNode;
  top: number;
  bottom: number;
  onOpen: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  const pad = usePanePadding();
  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      data={data}
      keyExtractor={(s) => s.id}
      keyboardDismissMode="on-drag"
      contentContainerStyle={[pad, { paddingTop: top, paddingBottom: bottom }]}
      ListHeaderComponent={header ? <>{header}</> : undefined}
      ListEmptyComponent={<EmptyState emoji="🔍" title="No matches" body="Try a different search or filter." />}
      renderItem={({ item }) => (
        <SpotRow spot={item} onPress={() => onOpen(item.id)} onToggleFavorite={() => onToggleFavorite(item.id)} />
      )}
      ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
    />
  );
}

const useStyles = makeStyles((c, t) => ({
  root: { flex: 1, backgroundColor: c.background },
  controls: { gap: spacing.md, marginBottom: spacing.lg },
}));
