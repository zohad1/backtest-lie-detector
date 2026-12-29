/** A screen has about two thousand points from left to right. More would only be slow. */
const POINTS = 1000;
export function thin(results: readonly number[]): number[] {
  const each = Math.ceil(results.length / POINTS);
  if (each === 1) return [...results];
  return Array.from({ length: Math.ceil(results.length / each) }, (_, i) =>
    results.slice(i * each, (i + 1) * each).reduce((a, b) => a + b, 0),
  );
}
