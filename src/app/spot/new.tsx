import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { SpotForm } from '@/components/SpotForm';
import type { SpotInput } from '@/domain/types';
import { haptic } from '@/lib/haptics';
import { useSpotsStore } from '@/stores/spotsStore';

/** New spot, optionally prefilled from an Apple Maps result (`prefill` = JSON SpotInput). */
export default function NewSpotScreen() {
  const addSpot = useSpotsStore((s) => s.addSpot);
  const { prefill } = useLocalSearchParams<{ prefill?: string }>();
  const [initial] = useState<SpotInput | undefined>(() => {
    if (!prefill) return undefined;
    try {
      const parsed = JSON.parse(prefill) as Partial<SpotInput>;
      return {
        name: '',
        type: 'place',
        cuisines: [],
        modes: ['dineIn', 'takeout'],
        favorite: true,
        ...parsed,
      };
    } catch {
      return undefined;
    }
  });

  return (
    <SpotForm
      initial={initial}
      submitLabel="Add spot"
      onSubmit={(input) => {
        addSpot(input);
        haptic.success();
        router.back();
      }}
    />
  );
}
