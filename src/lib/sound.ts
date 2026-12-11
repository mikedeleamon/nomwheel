import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { useSettingsStore } from '@/stores/settingsStore';

const TICK_POOL = 4;
/** Ticks closer together than this are dropped, so a fast wheel doesn't turn into a buzz. */
const MIN_TICK_GAP_MS = 45;
const TICK_VOLUME = 0.55;

let ticks: AudioPlayer[] | null = null;
let land: AudioPlayer | null = null;
let next = 0;
let lastTick = 0;

function load() {
  if (ticks) return;
  // Respect the silent switch and play over the user's music instead of stopping it.
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  ticks = Array.from({ length: TICK_POOL }, () => {
    const p = createAudioPlayer(require('../../assets/sounds/tick.wav'));
    p.volume = TICK_VOLUME;
    return p;
  });
  land = createAudioPlayer(require('../../assets/sounds/land.wav'));
  land.volume = 0.8;
}

function replay(p: AudioPlayer) {
  p.seekTo(0).catch(() => {});
  p.play();
}

const enabled = () => useSettingsStore.getState().sound;

/** Wheel sound effects that respect the user's Sound setting. */
export const sfx = {
  /** Load the players ahead of the first spin so the first tick isn't late. */
  prepare: () => {
    if (enabled()) load();
  },
  /** A tick at `strength` 0–1 (the wheel's speed): quieter as the wheel slows. */
  tick: (strength = 1) => {
    if (!enabled()) return;
    const now = Date.now();
    if (now - lastTick < MIN_TICK_GAP_MS) return;
    lastTick = now;
    load();
    const p = ticks![next];
    next = (next + 1) % TICK_POOL;
    p.volume = TICK_VOLUME * (0.35 + 0.65 * Math.max(0, Math.min(1, strength)));
    replay(p);
  },
  land: () => {
    if (!enabled()) return;
    load();
    replay(land!);
  },
};
