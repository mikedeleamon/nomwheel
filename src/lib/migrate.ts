/**
 * Saved data outlives the app version that wrote it. When a store's saved shape changes, raise its
 * `version` and add a step for the new version: `migrator({ 2: (old) => ({ ...old, newField: 1 }) })`.
 * A step turns the shape of the version before it into its own. Steps run in order, from the saved
 * version up, so a phone that skipped an update still catches up.
 *
 * Every persisted store passes one as `migrate`. Without it, zustand drops the saved state whenever
 * the version changes, which would wipe people's spots, presets and history.
 */
export function migrator<S>(steps: Record<number, (state: unknown) => unknown> = {}) {
  const versions = Object.keys(steps)
    .map(Number)
    .sort((a, b) => a - b);
  return (saved: unknown, from: number): S =>
    versions.filter((v) => v > from).reduce((state, v) => steps[v](state), saved) as S;
}
