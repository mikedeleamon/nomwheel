// Wheel math and session rules. Pure functions, no React. See docs/PRODUCT_SPEC.md §3.5–3.6.
//
// Angles are in degrees, measured clockwise from 12 o'clock in the wheel's own frame.
// The pointer sits at 12 o'clock on screen. A wheel rotated clockwise by `rotation` degrees
// shows wheel-angle `(-rotation) mod 360` under the pointer.

export interface Slice {
  spotId: string;
  /** The spot's learned weight when it joined tonight's wheel. Learning from tonight's rejections
   *  applies from the next session, so a rejection shrinks a slice by exactly `rejectScale`. */
  weight: number;
  /** Session-only multiplier. Each rejection halves it. */
  sessionScale: number;
  /** Won a spin this session and was rejected. */
  touched: boolean;
}

export interface WheelSession {
  slices: Slice[];
  /** Spot ids rejected this session, in order. */
  rejections: string[];
  /** Every slice has been touched: the next result can't be rejected. */
  finalSpin: boolean;
}

export interface Segment {
  spotId: string;
  /** Start angle, degrees clockwise from top. */
  start: number;
  /** Angular size in degrees. */
  sweep: number;
  /** Probability of winning (= sweep / 360). */
  share: number;
}

export const SESSION_RULES = {
  /** A rejected slice shrinks to this fraction of its current size (D8). */
  rejectScale: 0.5,
  /** Visual floor: a slice never drops below this fraction of an equal slice. */
  minShareOfEqual: 0.15,
} as const;

export const mod360 = (deg: number) => ((deg % 360) + 360) % 360;

export type WeightOf = (spotId: string) => number;

const freshSlice = (spotId: string, weightOf: WeightOf): Slice => ({
  spotId,
  weight: weightOf(spotId),
  sessionScale: 1,
  touched: false,
});

export function newSession(spotIds: string[], weightOf: WeightOf): WheelSession {
  return {
    slices: spotIds.map((id) => freshSlice(id, weightOf)),
    rejections: [],
    finalSpin: false,
  };
}

/**
 * Bring a session in line with the current spot list: keep the state of slices that are still
 * present, add new spots fresh, drop removed ones.
 */
export function syncSession(session: WheelSession | null, spotIds: string[], weightOf: WeightOf): WheelSession {
  if (!session) return newSession(spotIds, weightOf);
  const byId = new Map(session.slices.map((s) => [s.spotId, s]));
  const slices = spotIds.map((id) => byId.get(id) ?? freshSlice(id, weightOf));
  return { ...session, slices, finalSpin: isFinal(slices) };
}

const isFinal = (slices: Slice[]) => slices.length > 1 && slices.every((s) => s.touched);

/** Shrink a rejected slice for tonight and mark it touched. */
export function rejectSlice(session: WheelSession, spotId: string): WheelSession {
  const slices = session.slices.map((s) =>
    s.spotId === spotId ? { ...s, sessionScale: s.sessionScale * SESSION_RULES.rejectScale, touched: true } : s,
  );
  return { slices, rejections: [...session.rejections, spotId], finalSpin: isFinal(slices) };
}

/**
 * Slice sizes: learned weight × session scale, normalized, with a visual floor so a shrunk slice
 * stays visible. The floor is part of the odds, so what you see is exactly what can win.
 */
export function layoutSegments(slices: Slice[]): Segment[] {
  const n = slices.length;
  if (n === 0) return [];
  const raw = slices.map((s) => Math.max(0, s.weight * s.sessionScale));
  const floor = SESSION_RULES.minShareOfEqual / n;

  // Clamp small slices to the floor and share the rest among the others, until stable.
  const clamped = new Array<boolean>(n).fill(false);
  let shares = normalize(raw);
  for (let pass = 0; pass < n; pass++) {
    let changed = false;
    shares.forEach((v, i) => {
      if (!clamped[i] && v < floor) {
        clamped[i] = true;
        changed = true;
      }
    });
    if (!changed) break;
    const free = 1 - floor * clamped.filter(Boolean).length;
    const freeRaw = normalize(raw.map((r, i) => (clamped[i] ? 0 : r)));
    shares = shares.map((_, i) => (clamped[i] ? floor : freeRaw[i] * free));
  }

  let start = 0;
  return slices.map((s, i) => {
    const seg = { spotId: s.spotId, start, sweep: shares[i] * 360, share: shares[i] };
    start += seg.sweep;
    return seg;
  });
}

function normalize(values: number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0) {
    const live = values.length;
    return values.map(() => 1 / live);
  }
  return values.map((v) => v / total);
}

/** Pick the winner first, by weighted random over the visible slice sizes. */
export function pickWinner(segments: Segment[], rand: () => number = Math.random): Segment {
  const r = rand();
  let acc = 0;
  for (const seg of segments) {
    acc += seg.share;
    if (r < acc) return seg;
  }
  return segments[segments.length - 1];
}

/** A random point inside the winning slice, away from its edges so the result is unambiguous. */
export function landingAngle(seg: Segment, rand: () => number = Math.random): number {
  return seg.start + seg.sweep * (0.15 + 0.7 * rand());
}

/** How a spin length plays out. `power` is the ease-out curve: 2 = steady friction, 4 = long slow creep. */
export type SpinFeel = 'normal' | 'dramatic' | 'short';
export const SPIN_FEEL: Record<SpinFeel, { power: number; baseMs: number; minMs: number; maxMs: number; minTurns: number }> = {
  normal: { power: 3, baseMs: 5000, minMs: 3500, maxMs: 7500, minTurns: 2 },
  dramatic: { power: 4, baseMs: 7000, minMs: 5000, maxMs: 10000, minTurns: 2 },
  // Reduce Motion: quick and plain.
  short: { power: 2, baseMs: 1400, minMs: 900, maxMs: 1800, minTurns: 1 },
};

/**
 * Wheel speeds in degrees per second. Below `min` a release only coasts. A counted flick slower than
 * `floor` gets a small push up to it (or a slow start would crawl for ages); a tap spins at `tap`.
 */
export const FLICK = { min: 360, floor: 600, tap: 800, max: 2400 };

export interface SpinPlan {
  /** Final rotation in degrees; the landing angle sits under the pointer. */
  target: number;
  durationMs: number;
  /** Ease-out power for the deceleration curve. */
  power: number;
  /** 1 = clockwise, -1 = counter-clockwise. */
  direction: 1 | -1;
}

/**
 * Plan a spin that starts at the flick's speed and direction and slows to a stop on `landing`.
 * The curve is rotation(t) = D · (1 − (1 − t/T)^power), whose starting speed is power · D / T. A harder
 * flick travels further and takes longer, like a heavier spin. The winner is chosen before this is
 * called, so the stop is fair whatever the flick; only the number of turns and the time adjust.
 */
export function planSpin(current: number, landing: number, velocity: number, feel: SpinFeel): SpinPlan {
  const f = SPIN_FEEL[feel];
  const direction: 1 | -1 = velocity < 0 ? -1 : 1;
  const speed = Math.min(FLICK.max, Math.max(FLICK.floor, Math.abs(velocity) || FLICK.tap));
  const heft = (speed - FLICK.floor) / (FLICK.max - FLICK.floor);
  const wantMs = f.baseMs * (0.8 + 0.6 * heft);
  const wantDistance = (speed * (wantMs / 1000)) / f.power;
  // Extra distance past whole turns that brings the landing angle to the pointer, in the spin's direction.
  const offset = direction === 1 ? mod360(-landing - current) : mod360(landing + current);
  const turns = Math.max(f.minTurns, Math.round((wantDistance - offset) / 360));
  const distance = turns * 360 + offset;
  const durationMs = Math.round(Math.min(f.maxMs, Math.max(f.minMs, (f.power * distance * 1000) / speed)));
  return { target: current + direction * distance, durationMs, power: f.power, direction };
}

/** How far the wheel may overshoot and rock back at the stop without leaving the winning slice. */
export function settleDegrees(sweep: number): number {
  return Math.min(4, sweep * 0.1);
}

/** Which segment is under the pointer at a given rotation. */
export function segmentAt(segments: Segment[], rotation: number): number {
  const a = mod360(-rotation);
  for (let i = 0; i < segments.length; i++) {
    if (a < segments[i].start + segments[i].sweep) return i;
  }
  return segments.length - 1;
}
