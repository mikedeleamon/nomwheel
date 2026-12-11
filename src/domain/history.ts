// Long-term learning and History stats. Pure functions. See PRODUCT_SPEC §3.6 and §3.8.

import { LEARNED_WEIGHT, type Spot, type SpotType } from './types';

export const LEARNING = {
  /** Each rejection multiplies a spot's learned weight by this (D8). */
  rejectFactor: 0.9,
  /** Each accepted pick adds this back. */
  acceptBonus: 0.05,
} as const;

const clampWeight = (w: number) =>
  Math.round(Math.min(LEARNED_WEIGHT.max, Math.max(LEARNED_WEIGHT.min, w)) * 1000) / 1000;

export const weightAfterReject = (w: number) => clampWeight(w * LEARNING.rejectFactor);
export const weightAfterAccept = (w: number) => clampWeight(w + LEARNING.acceptBonus);

/** One "Let's go": what was picked, how, and what got rejected on the way. */
export interface HistoryEntry {
  id: string;
  at: string;
  spotId: string;
  /** Snapshots, so the entry still reads right if the spot is edited or deleted. */
  spotName: string;
  spotType: SpotType;
  cuisines: string[];
  /** How the wheel was built, e.g. "Quick spin", "Date night", "She picked Thai". */
  modeLabel: string;
  /** Names of spots rejected that session, in order (repeats possible). */
  rejected: string[];
  /** Won the Final Spin. */
  final: boolean;
  /** Was the only slice. */
  only: boolean;
}

export interface HistoryStats {
  total: number;
  mostPicked: { spotId: string; name: string; count: number }[];
  /** Cuisines picked at least twice this calendar month. */
  cuisinesThisMonth: { cuisine: string; count: number }[];
  /** Saved spots picked before but not in the last `staleDays` days, oldest first. */
  notInAWhile: { spot: Spot; days: number }[];
  avgRejections: number;
}

const DAY = 24 * 60 * 60 * 1000;

export function historyStats(entries: HistoryEntry[], spots: Spot[], now = new Date(), staleDays = 30): HistoryStats {
  const bySpot = new Map<string, { name: string; count: number }>();
  // Entries are newest first, so the first name seen is the latest one.
  for (const e of entries) {
    const cur = bySpot.get(e.spotId);
    if (cur) cur.count++;
    else bySpot.set(e.spotId, { name: e.spotName, count: 1 });
  }
  const mostPicked = [...bySpot]
    .map(([spotId, v]) => ({ spotId, ...v }))
    .filter((x) => x.count > 1)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 3);

  const month = new Map<string, number>();
  for (const e of entries) {
    const d = new Date(e.at);
    if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) continue;
    for (const c of new Set(e.cuisines)) month.set(c, (month.get(c) ?? 0) + 1);
  }
  const cuisinesThisMonth = [...month]
    .map(([cuisine, count]) => ({ cuisine, count }))
    .filter((x) => x.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const notInAWhile = spots
    .filter((s) => s.lastPickedAt)
    .map((spot) => ({ spot, days: Math.floor((now.getTime() - new Date(spot.lastPickedAt!).getTime()) / DAY) }))
    .filter((x) => x.days >= staleDays)
    .sort((a, b) => b.days - a.days)
    .slice(0, 3);

  const avgRejections = entries.length
    ? entries.reduce((sum, e) => sum + e.rejected.length, 0) / entries.length
    : 0;

  return { total: entries.length, mostPicked, cuisinesThisMonth, notInAWhile, avgRejections };
}

/** "Today", "Yesterday", or a short date, for grouping the timeline. */
export function dayLabel(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(now) - startOf(d)) / DAY);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
}

/** Group entries (newest first) by day, keeping order. */
export function groupByDay(entries: HistoryEntry[], now = new Date()): { day: string; entries: HistoryEntry[] }[] {
  const groups: { day: string; entries: HistoryEntry[] }[] = [];
  for (const e of entries) {
    const day = dayLabel(e.at, now);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.entries.push(e);
    else groups.push({ day, entries: [e] });
  }
  return groups;
}

/** "Picked 3× · rejected 1× · last picked 4 days ago", for the spot screen. */
export function spotStatsLine(spot: Spot, now = new Date()): string {
  const parts = [`Picked ${spot.timesPicked}×`, `rejected ${spot.timesRejected}×`];
  if (spot.lastPickedAt) {
    const days = Math.floor((now.getTime() - new Date(spot.lastPickedAt).getTime()) / DAY);
    parts.push(days === 0 ? 'last picked today' : days === 1 ? 'last picked yesterday' : `last picked ${days} days ago`);
  }
  return parts.join(' · ');
}
