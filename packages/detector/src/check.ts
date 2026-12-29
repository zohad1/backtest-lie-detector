import {
  chanceOfBest,
  chanceOfLuck,
  deflatedSharpe,
  LEVEL,
  mostVersions,
  repeated,
  resultsNeeded,
} from './luck.ts';
import { above } from './normal.ts';
import { type Shape, shapeOf } from './shape.ts';

/**
 * lost: it made no money, so there is nothing to explain.
 * unknown: too few results, or hardly any losses yet.
 * luck: luck is enough to explain it.
 * more: luck alone hardly explains it.
 */
export type Verdict = 'lost' | 'unknown' | 'luck' | 'more';

/** With fewer, the chance that is calculated cannot be trusted, see docs/adr/0001. */
export const FEWEST = { results: 30, wins: 5, losses: 5 };

export interface Report {
  verdict: Verdict;
  versions: number;
  /** After costs. */
  total: number;
  wins: number;
  losses: number;
  shape: Shape;
  /** Chance that luck does this well: with one try, and with the best of all versions. */
  chance: number;
  chanceOfBest: number;
  /** Luck is enough, if more versions than this were tried. */
  mostVersions: number;
  deflatedSharpe: number;
  /** Results needed at this pace to rule out luck. Null if it does not make money. */
  needed: number | null;
  signs: {
    /** So many of the best results carry the whole profit. */
    few: { isBad: boolean; best: number };
    /** Average result in the first and in the second half. */
    fading: { isBad: boolean; halves: [number, number] };
    /** So many average wins pay for the worst loss. */
    pennies: { isBad: boolean; winsPerWorst: number };
    /** This many results are worth as much as all of them, because they carry over. */
    smooth: { isBad: boolean; worth: number };
  };
}

export interface Settings {
  /** How many versions were tried before this one was chosen, with it. */
  versions?: number;
  /** What one trade costs, in the unit of the results. */
  cost?: number;
  /** What was earned at the same time without any skill, for example by the whole market. */
  benchmark?: readonly number[] | undefined;
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const average = (values: readonly number[]) => (values.length ? sum(values) / values.length : 0);

/** The results that count: after costs, and only what is better than the market. */
export const netOf = (results: readonly number[], { cost = 0, benchmark }: Settings) =>
  results.map((result, i) => result - cost - (benchmark?.[i] ?? 0));

function bestThatCarry(results: readonly number[], total: number): number {
  let left = total;
  const best = [...results].sort((a, b) => b - a);
  let count = 0;
  while (left > 0 && count < best.length) left -= best[count++] ?? 0;
  return count;
}

function halvesOf(results: readonly number[]) {
  const middle = Math.floor(results.length / 2);
  const parts = [results.slice(0, middle), results.slice(middle)].map(shapeOf) as [Shape, Shape];
  const error = Math.hypot(
    ...parts.map(({ mean, sharpe, count }) => mean / sharpe / Math.sqrt(count)),
  );
  const [first, second] = parts;
  const isWorse = above((first.mean - second.mean) / error) < LEVEL;
  return {
    isBad: second.mean <= 0 || isWorse,
    halves: [first.mean, second.mean] as [number, number],
  };
}

export function check(results: readonly number[], settings: Settings = {}): Report {
  const { versions = 1 } = settings;
  const net = netOf(results, settings);
  if (net.length < 4) throw new RangeError('At least four results are needed.');
  const shape = shapeOf(net);
  // Rounding can make equal numbers look a little different, so they are compared directly.
  if (net.every((r) => r === net[0]) || !Number.isFinite(shape.sharpe))
    throw new RangeError('All results are the same.');
  const total = sum(net);
  const won = net.filter((r) => r > 0);
  const lost = net.filter((r) => r < 0);
  const chance = chanceOfLuck(shape);
  const best = chanceOfBest(chance, versions);
  const isEnough =
    net.length >= FEWEST.results && won.length >= FEWEST.wins && lost.length >= FEWEST.losses;

  let verdict: Verdict = best < LEVEL ? 'more' : 'luck';
  if (!isEnough) verdict = 'unknown';
  if (total <= 0) verdict = 'lost';

  const carry = bestThatCarry(net, total);
  const worst = Math.max(0, -net.reduce((a, b) => Math.min(a, b), 0));
  const winsPerWorst = won.length ? worst / average(won) : 0;
  const needed = resultsNeeded(shape, versions);
  return {
    verdict,
    versions,
    total,
    wins: won.length,
    losses: lost.length,
    shape,
    chance,
    chanceOfBest: best,
    mostVersions: mostVersions(chance),
    deflatedSharpe: deflatedSharpe(shape, versions),
    needed: Number.isFinite(needed) ? needed : null,
    signs: {
      few: { isBad: total > 0 && carry <= 5, best: carry },
      fading: halvesOf(net),
      pennies: { isBad: winsPerWorst >= 10, winsPerWorst },
      smooth: { isBad: repeated(shape) > 1, worth: Math.round(shape.count / repeated(shape)) },
    },
  };
}
