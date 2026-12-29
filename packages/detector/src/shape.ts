/** What a list of results looks like, in five numbers. */
export interface Shape {
  count: number;
  mean: number;
  /** Mean divided by deviation: the Sharpe ratio for one result, not for a year. */
  sharpe: number;
  /** Below 0: many small wins and a few large losses. */
  skew: number;
  /** 3 is normal. More means that extreme results are common. */
  kurtosis: number;
  /** How much of one result carries over into the next, from -1 to 1. */
  carry: number;
}

export function shapeOf(results: readonly number[]): Shape {
  const count = results.length;
  const mean = results.reduce((sum, r) => sum + r, 0) / count;
  let [two, three, four, next] = [0, 0, 0, 0];
  for (const [i, r] of results.entries()) {
    const d = r - mean;
    two += d * d;
    three += d ** 3;
    four += d ** 4;
    if (i) next += d * ((results[i - 1] ?? 0) - mean);
  }
  const variance = two / count;
  const deviation = Math.sqrt(variance);
  return {
    count,
    mean,
    sharpe: mean / Math.sqrt(two / (count - 1)),
    skew: three / count / deviation ** 3,
    kurtosis: four / count / variance ** 2,
    carry: next / two,
  };
}
