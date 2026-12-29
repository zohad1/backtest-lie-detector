/** Chance that a normal value is above z. Right to seven digits, also far out in the tail. */
export function above(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + x / 2);
  // Numerical Recipes, "erfcc".
  const terms = [
    -1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807, -1.13520398,
    1.48851587, -0.82215223, 0.17087277,
  ];
  const sum = terms.reduceRight((rest, term) => term + t * rest, 0);
  const tail = (t * Math.exp(-x * x + sum)) / 2;
  return z >= 0 ? tail : 1 - tail;
}

/** The z that a normal value exceeds with this chance. */
export function exceeded(chance: number): number {
  if (chance <= 0) return Number.POSITIVE_INFINITY;
  if (chance >= 1) return Number.NEGATIVE_INFINITY;
  if (chance > 0.5) return -exceeded(1 - chance);
  // A first guess (Abramowitz and Stegun, 26.2.23), made exact with a few steps of Newton.
  const t = Math.sqrt(-2 * Math.log(chance));
  let z =
    t -
    (2.515517 + 0.802853 * t + 0.010328 * t * t) /
      (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3);
  for (let i = 0; i < 3; i++) {
    const density = Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
    z += (above(z) - chance) / density;
  }
  return z;
}
