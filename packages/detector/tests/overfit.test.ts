import { describe, expect, test } from 'vitest';
import { halves, overfit } from '../src/overfit.ts';
import { normal, random } from '../src/random.ts';

const make = (count: number, length: number, seed: number, skill = (_: number) => 0) => {
  const next = random(seed);
  return Array.from({ length: count }, (_, n) =>
    Array.from({ length }, () => normal(next) + skill(n)),
  );
};
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const seeds = Array.from({ length: 30 }, (_, i) => i + 1);

test('blocks are split in all ways', () => {
  expect(halves(4)).toEqual([
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [1, 3],
    [2, 3],
  ]);
  expect(halves(16)).toHaveLength(12870);
});

describe('overfit', () => {
  test('without any skill, the winner is as good as a random choice', () => {
    const found = seeds.map((seed) => overfit(make(20, 160, seed), 1).probability);
    expect(average(found)).toBeGreaterThan(0.4);
    expect(average(found)).toBeLessThan(0.65);
  });
  test('one version that is really better is found', () => {
    const { best, probability, loss, chance } = overfit(
      make(20, 500, 3, (n) => (n === 7 ? 0.35 : 0)),
    );
    expect(best).toBe(7);
    expect(probability).toBeLessThan(0.05);
    expect(loss).toBeLessThan(0.05);
    expect(chance).toBeLessThan(0.01);
  });
  test('a version that only works in one half is noticed', () => {
    const versions = make(20, 400, 4);
    versions[3] = (versions[3] ?? []).map((r, i) => r + (i < 200 ? 0.6 : -0.5));
    expect(overfit(versions, 1).probability).toBeGreaterThan(0.2);
  });
  test('copies of one version are one try, not many', () => {
    const [one = []] = make(1, 300, 6, () => 0.13);
    const copies = Array.from({ length: 50 }, () => [...one]);
    const alone = overfit([one, one]).chance;
    expect(overfit(copies).chance).toBeCloseTo(alone, 1);
    expect(overfit(copies, 1).probability).toBe(0.5);
  });
  test('false alarms of the chance: 5% are allowed', () => {
    const rounds = Array.from({ length: 150 }, (_, i) => i + 100);
    const alarms = rounds.filter((seed) => overfit(make(10, 120, seed), 200).chance < 0.05);
    expect(alarms.length / rounds.length).toBeLessThan(0.1);
  });
  test('says what is missing', () => {
    expect(() => overfit([[1, 2]])).toThrow('two versions');
    expect(() => overfit([[1, 2], [1]])).toThrow('same number');
    expect(() => overfit([Array(39).fill(1), Array(39).fill(1)])).toThrow('40');
  });
});
