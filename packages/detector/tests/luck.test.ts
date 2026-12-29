import { describe, expect, test } from 'vitest';
import { check, FEWEST } from '../src/check.ts';
import {
  bestByLuck,
  chanceOfBest,
  chanceOfLuck,
  deflatedSharpe,
  mostVersions,
  resultsNeeded,
} from '../src/luck.ts';
import { above, exceeded } from '../src/normal.ts';
import { normal, type Random, random } from '../src/random.ts';
import { type Shape, shapeOf } from '../src/shape.ts';

describe('normal distribution', () => {
  // From scipy.stats.norm.sf
  test.each([
    [0, 0.5],
    [1, 0.15865525393145707],
    [-1.644853626951, 0.95],
    [3, 0.0013498980316300933],
    [6, 9.865876450376981e-10],
    [10, 7.61985302416047e-24],
  ])('above %f', (z, chance) => {
    expect(above(z) / chance).toBeCloseTo(1, 6);
    expect(exceeded(above(z))).toBeCloseTo(z, 5);
  });
});

/** The example in Bailey and López de Prado (2014), page 9. */
describe('the example of the paper', () => {
  const shape: Shape = {
    count: 1250,
    mean: 1,
    sharpe: 2.5 / Math.sqrt(250),
    skew: -3,
    kurtosis: 10,
    carry: 0,
  };
  const variance = 0.5 / 250;
  test('the best of 100 versions reaches 0.1132 by luck', () => {
    expect(bestByLuck(100, variance)).toBeCloseTo(0.1132, 4);
  });
  test.each([
    [shape, 100, 0.9004],
    [shape, 46, 0.9505],
    [{ ...shape, skew: 0, kurtosis: 3 }, 88, 0.9505],
  ])('deflated Sharpe ratio %#', (shape, versions, expected) => {
    expect(deflatedSharpe(shape, versions, variance)).toBeCloseTo(expected, 4);
  });
});

test('shape agrees with scipy', () => {
  // skew, kurtosis(fisher=False), mean / std(ddof=1)
  const shape = shapeOf([1, -2, 3, 4, -1, 0.5, 7, -3]);
  expect(shape.sharpe).toBeCloseTo(0.355813, 6);
  expect(shape.skew).toBeCloseTo(0.443554, 6);
  expect(shape.kurtosis).toBeCloseTo(2.169565, 6);
});

test('versions', () => {
  expect(chanceOfBest(0.01, 1)).toBeCloseTo(0.01, 12);
  expect(chanceOfBest(0.01, 100)).toBeCloseTo(1 - 0.99 ** 100, 12);
  expect(chanceOfBest(1e-18, 1000)).toBeCloseTo(1e-15, 25);
  expect(mostVersions(0.06)).toBe(0);
  expect(mostVersions(0.0499999)).toBe(1);
  for (const chance of [0.03, 0.004, 0.0001]) {
    const most = mostVersions(chance);
    expect(chanceOfBest(chance, most)).toBeLessThanOrEqual(0.05);
    expect(chanceOfBest(chance, most + 1)).toBeGreaterThan(0.05);
  }
});

test('the results that are needed are really enough', () => {
  const shape = { ...shapeOf([1, -1, 1, 1, -1, 1, -1, 1]), sharpe: 0.1, carry: 0 };
  for (const versions of [1, 20]) {
    const count = resultsNeeded(shape, versions);
    const chance = (count: number) => chanceOfBest(chanceOfLuck({ ...shape, count }), versions);
    expect(chance(count)).toBeLessThanOrEqual(0.0501);
    expect(chance(count - 5)).toBeGreaterThan(0.05);
  }
});

/** Records whose truth is known. All have no skill at all. */
const MARKETS: Record<string, (length: number, next: Random) => number[]> = {
  normal: (length, next) => Array.from({ length }, () => normal(next)),
  'extreme days': (length, next) =>
    Array.from({ length }, () => {
      const chi = Array.from({ length: 4 }, () => normal(next) ** 2).reduce((a, b) => a + b);
      return normal(next) / Math.sqrt(chi / 4);
    }),
  'calm and storm': (length, next) => {
    let variance = 1;
    return Array.from({ length: length + 100 }, () => {
      const result = Math.sqrt(variance) * normal(next);
      variance = 0.03 + 0.07 * result * result + 0.9 * variance;
      return result;
    }).slice(100);
  },
  'carries over': (length, next) => {
    let last = 0;
    return Array.from({ length: length + 20 }, () => {
      last = 0.3 * last + normal(next);
      return last;
    }).slice(20);
  },
  'picks up pennies': (length, next) =>
    Array.from({ length }, () => (next() < 0.05 ? -19 : 1) + 0.01 * normal(next)),
  'plays the lottery': (length, next) =>
    Array.from({ length }, () => (next() < 0.05 ? 19 : -1) + 0.01 * normal(next)),
};

const share = (rounds: number, isFound: (next: Random) => boolean) => {
  const next = random(11);
  let found = 0;
  for (let i = 0; i < rounds; i++) if (isFound(next)) found++;
  return found / rounds;
};

describe('false alarms: no skill, but called more than luck. 5% are allowed', () => {
  for (const [name, make] of Object.entries(MARKETS))
    test.each([30, 60, 120, 250, 1000])(`${name}, %i results`, (length) => {
      const rate = share(2500, (next) => check(make(length, next)).verdict === 'more');
      expect(rate).toBeLessThan(length < 60 ? 0.1 : 0.085);
    });

  test.each([5, 50])('the best of %i versions', (versions) => {
    const rate = share(800, (next) => {
      const tried = Array.from({ length: versions }, () => MARKETS.normal?.(250, next) ?? []);
      const best = tried.reduce((a, b) => (shapeOf(b).sharpe > shapeOf(a).sharpe ? b : a));
      return check(best, { versions }).verdict === 'more';
    });
    expect(rate).toBeGreaterThan(0.025);
    expect(rate).toBeLessThan(0.075);
  });
});

test('real skill is found', () => {
  const rate = share(500, (next) => {
    const results = Array.from({ length: 400 }, () => normal(next) + 0.2);
    return check(results, { versions: 10 }).verdict === 'more';
  });
  expect(rate).toBeGreaterThan(0.85);
});

describe('check', () => {
  const next = random(5);
  const good = Array.from({ length: 300 }, () => normal(next) + 0.3);
  test('says when it cannot say', () => {
    expect(check(good.slice(0, FEWEST.results - 1)).verdict).toBe('unknown');
    expect(check([...good.filter((r) => r > 0), -1]).verdict).toBe('unknown');
    expect(check(good.map((r) => -r)).verdict).toBe('lost');
    expect(() => check([1, 1, 1, 1, 1])).toThrow('All results are the same.');
    expect(() => check(Array(100).fill(0.1))).toThrow('All results are the same.');
    expect(() => check([1, 2])).toThrow(RangeError);
  });
  test('costs and the market are taken off', () => {
    const plain = check(good);
    expect(plain.verdict).toBe('more');
    expect(check(good, { cost: 0.3 }).total).toBeCloseTo(plain.total - 90, 6);
    expect(check(good, { cost: 0.3 }).verdict).not.toBe('more');
    expect(check(good, { benchmark: good.map((r) => r - 0.001 * normal(next)) }).verdict).not.toBe(
      'more',
    );
  });
  test('every sign can be seen', () => {
    const { signs } = check(good);
    expect(Object.values(signs).map(({ isBad }) => isBad)).toEqual([false, false, false, false]);

    const lucky = [...Array.from({ length: 60 }, (_, i) => (i % 2 ? 1 : -1.2)), 20, 5];
    expect(check(lucky).signs.few).toEqual({ isBad: true, best: 1 });

    const tired = good.map((r, i) => (i < 150 ? r + 0.5 : r - 0.5));
    expect(check(tired).signs.fading.isBad).toBe(true);

    const pennies = Array.from({ length: 200 }, (_, i) => (i % 40 === 39 ? -30 : 1));
    expect(check(pennies).signs.pennies).toEqual({ isBad: true, winsPerWorst: 30 });

    const smooth = good.map((r, i) => r + (good[i - 1] ?? 0) + (good[i - 2] ?? 0));
    expect(check(smooth).signs.smooth.isBad).toBe(true);
    expect(check(smooth).signs.smooth.worth).toBeLessThan(150);
  });
  test('the best results carry the profit', () => {
    expect(check([5, 4, 3, -1, -1]).signs.few.best).toBe(3);
  });
});
