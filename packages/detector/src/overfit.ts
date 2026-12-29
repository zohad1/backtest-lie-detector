import { random } from './random.ts';

export interface Overfit {
  /** Which version was best over the whole time. */
  best: number;
  /**
   * How often the winner of one half was in the lower half of all versions in the other half
   * (Bailey, Borwein, López de Prado and Zhu, 2015). 0.5 is what a random choice would give.
   */
  probability: number;
  /** How often the winner of one half lost money in the other half. */
  loss: number;
  splits: number;
  /** Some of the splits: Sharpe ratio of the winner where it won, and afterwards. */
  pairs: [number, number][];
  /** Chance that the best of these versions looks this good by luck alone. */
  chance: number;
}

/** Sharpe ratio from count, sum, and sum of squares. */
function ratio(count: number, sum: number, squares: number) {
  const variance = squares / count - (sum / count) ** 2;
  return variance > 1e-18 ? sum / count / Math.sqrt(variance) : 0;
}

/** All ways to take half of the blocks, as lists of numbers. */
export function halves(blocks: number): number[][] {
  const found: number[][] = [];
  const take = (from: number, chosen: number[]) => {
    if (chosen.length === blocks / 2) return void found.push(chosen);
    for (let i = from; i < blocks; i++) take(i + 1, [...chosen, i]);
  };
  take(0, []);
  return found;
}

const indexOfBest = (values: ArrayLike<number>) => {
  let best = 0;
  for (let i = 1; i < values.length; i++)
    if ((values[i] as number) > (values[best] as number)) best = i;
  return best;
};

/**
 * Compares the best version with luck, by shuffling days. All versions keep the same days, so it
 * counts that similar versions are not many tries (White, 2000).
 */
function chanceOfBestVersion(versions: readonly number[][], best: number, rounds: number): number {
  const length = versions[0]?.length ?? 0;
  const next = random(7);
  const means = versions.map((v) => v.reduce((a, b) => a + b, 0) / length);
  const centred = versions.map((v, n) => Float64Array.from(v, (r) => r - (means[n] as number)));
  const real = versions[best] as number[];
  const target = ratio(
    length,
    real.reduce((a, b) => a + b, 0),
    real.reduce((a, b) => a + b * b, 0),
  );
  // Days are taken in short runs, because calm and wild days come together.
  const run = Math.max(1, Math.round(length ** (1 / 3)));
  const days = new Int32Array(length);
  let better = 0;
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < length; i++)
      days[i] =
        i === 0 || next() < 1 / run
          ? Math.floor(next() * length)
          : ((days[i - 1] as number) + 1) % length;
    for (const values of centred) {
      let [sum, squares] = [0, 0];
      for (let i = 0; i < length; i++) {
        const value = values[days[i] as number] as number;
        sum += value;
        squares += value * value;
      }
      if (ratio(length, sum, squares) >= target) {
        better++;
        break;
      }
    }
  }
  return (better + 1) / (rounds + 1);
}

/** Needs the results of every version that was tried, for the same days. */
export function overfit(versions: readonly number[][], rounds = 1000): Overfit {
  const length = versions[0]?.length ?? 0;
  if (versions.length < 2) throw new RangeError('At least two versions are needed.');
  if (versions.some((v) => v.length !== length))
    throw new RangeError('All versions must have the same number of results.');
  if (length < 40) throw new RangeError('At least 40 results for each version are needed.');
  // Blocks of at least ten results. 16 blocks can be split in 12,870 ways.
  const blocks = Math.min(16, 2 * Math.floor(length / 20));
  const edge = (block: number) => Math.floor((block * length) / blocks);
  const count = versions.length;
  const sums = new Float64Array(blocks * count);
  const squares = new Float64Array(blocks * count);
  for (const [n, results] of versions.entries())
    for (let block = 0; block < blocks; block++)
      for (let i = edge(block); i < edge(block + 1); i++) {
        const value = results[i] as number;
        sums[block * count + n] = (sums[block * count + n] as number) + value;
        squares[block * count + n] = (squares[block * count + n] as number) + value * value;
      }

  const measure = (chosen: number[], into: Float64Array) => {
    const size = chosen.reduce((sum, block) => sum + edge(block + 1) - edge(block), 0);
    for (let n = 0; n < count; n++) {
      let [sum, square] = [0, 0];
      for (const block of chosen) {
        sum += sums[block * count + n] as number;
        square += squares[block * count + n] as number;
      }
      into[n] = ratio(size, sum, square);
    }
  };

  const all = Array.from({ length: blocks }, (_, block) => block);
  const [before, after, whole] = [0, 0, 0].map(() => new Float64Array(count)) as [
    Float64Array,
    Float64Array,
    Float64Array,
  ];
  const splits = halves(blocks);
  const step = Math.ceil(splits.length / 400);
  const pairs: [number, number][] = [];
  let [low, loss] = [0, 0];
  for (const [i, chosen] of splits.entries()) {
    measure(chosen, before);
    measure(
      all.filter((block) => !chosen.includes(block)),
      after,
    );
    const winner = indexOfBest(before);
    const then = after[winner] as number;
    // Rank among all versions. Equal ones count half, or copies of one version would look bad.
    let rank = 0.5;
    for (const other of after) rank += other < then ? 1 : other === then ? 0.5 : 0;
    const middle = (count + 1) / 2;
    low += rank < middle ? 1 : rank === middle ? 0.5 : 0;
    if (then < 0) loss++;
    if (i % step === 0) pairs.push([before[winner] as number, then]);
  }
  measure(all, whole);
  const best = indexOfBest(whole);
  return {
    best,
    probability: low / splits.length,
    loss: loss / splits.length,
    splits: splits.length,
    pairs,
    chance: chanceOfBestVersion(versions, best, rounds),
  };
}
