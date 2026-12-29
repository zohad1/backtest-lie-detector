import { above, exceeded } from './normal.ts';
import type { Shape } from './shape.ts';

/** Below this chance, luck is no longer a good explanation. The usual level in science. */
export const LEVEL = 0.05;

/**
 * How uncertain a Sharpe ratio is, times the number of results. Skewed and extreme results make it
 * less certain (Bailey and López de Prado, 2012).
 */
const spread = ({ sharpe, skew, kurtosis }: Shape) =>
  1 - skew * sharpe + ((kurtosis - 1) / 4) * sharpe ** 2;

/**
 * If results carry over, 100 of them say less than 100. By this factor. It only counts if it is
 * clearly not a coincidence, see docs/adr/0001.
 */
export const repeated = ({ carry, count }: Shape) =>
  carry > 2 / Math.sqrt(count) ? (1 + carry) / (1 - carry) : 1;

/** Chance that a trader without any skill gets a Sharpe ratio like this or better. */
export function chanceOfLuck(shape: Shape): number {
  const error = Math.sqrt((spread(shape) * repeated(shape)) / (shape.count - 1));
  return above(shape.sharpe / error);
}

/** The same, for the best one of several versions that were tried. */
export const chanceOfBest = (chance: number, versions: number) =>
  -Math.expm1(versions * Math.log1p(-chance));

/** With more versions than this, luck is enough to explain the record. */
export function mostVersions(chance: number): number {
  if (chance >= LEVEL) return 0;
  // A chance of 0.05 in one version is exactly one version, in spite of rounding.
  return Math.floor(Math.log1p(-LEVEL) / Math.log1p(-chance) + 1e-9);
}

/** How many results like these are needed, until luck is no longer a good explanation. */
export function resultsNeeded(shape: Shape, versions: number): number {
  if (shape.sharpe <= 0) return Number.POSITIVE_INFINITY;
  const each = -Math.expm1(Math.log1p(-LEVEL) / versions);
  const needed = spread(shape) * repeated(shape) * (exceeded(each) / shape.sharpe) ** 2;
  return Math.ceil(needed) + 1;
}

const EULER = 0.5772156649015329;

/** The best Sharpe ratio to expect from versions without skill, if theirs vary this much. */
export const bestByLuck = (versions: number, variance: number) =>
  versions <= 1
    ? 0
    : Math.sqrt(variance) *
      ((1 - EULER) * exceeded(1 / versions) + EULER * exceeded(1 / (versions * Math.E)));

/**
 * The Deflated Sharpe Ratio as published (Bailey and López de Prado, 2014). People know this
 * number, so it is reported. The verdict does not use it, see docs/adr/0001.
 */
export function deflatedSharpe(shape: Shape, versions: number, variance = 1 / shape.count): number {
  const extra = shape.sharpe - bestByLuck(versions, variance);
  return 1 - above((extra * Math.sqrt(shape.count - 1)) / Math.sqrt(spread(shape)));
}
