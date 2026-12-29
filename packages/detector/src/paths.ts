import { type Random, random } from './random.ts';

/** Adds up results, so that they can be drawn. Starts at 0. */
export function pathOf(results: readonly number[]): number[] {
  const path = [0];
  for (const result of results) path.push((path.at(-1) as number) + result);
  return path;
}

/** Records with the same ups and downs, but without any skill: shuffled, and 0 on average. */
export function luckyPaths(results: readonly number[], count: number, seed = 1): number[][] {
  const next = random(seed);
  const mean = results.reduce((sum, r) => sum + r, 0) / results.length;
  return Array.from({ length: count }, () =>
    pathOf(results.map(() => (results[Math.floor(next() * results.length)] ?? 0) - mean)),
  );
}

/** Somebody who tosses a coin for every trade, and wins or loses 1. */
export const coins = (length: number, next: Random) =>
  Array.from({ length }, () => (next() < 0.5 ? -1 : 1));
