/** Clamp a rollout percentage to a whole number in 0..100 (NaN → 0). */
export function clampPercentage(p: number): number {
  if (!Number.isFinite(p)) return p === Infinity ? 100 : 0;
  return Math.round(Math.min(100, Math.max(0, p)));
}
