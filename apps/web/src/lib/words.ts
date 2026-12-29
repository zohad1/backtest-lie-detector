const plain = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
const fine = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 });

/** 13,513 or 0.0452, always with a sign that a screen reader reads out. */
export const amount = (value: number) =>
  `${value < 0 ? '−' : value > 0 ? '+' : ''}${(Math.abs(value) >= 100 ? plain : fine).format(Math.abs(value))}`;

export const whole = (value: number) => plain.format(value);

/** "5 of 1,000", with a group that is large enough to show at least one. */
export function outOf(chance: number): string {
  if (chance < 1e-7) return 'less than 1 of 10,000,000';
  let group = 100;
  while (chance * group < 1.95) group *= 10;
  return `${whole(Math.min(group - 1, chance * group))} of ${whole(group)}`;
}

/** A percentage that never says 0 or 100, because nothing here is certain. */
export function percent(chance: number): string {
  if (chance < 0.001) return 'under 0.1%';
  if (chance > 0.999) return 'over 99.9%';
  return `${chance < 0.1 || chance > 0.9 ? (chance * 100).toFixed(1) : (chance * 100).toFixed(0)}%`;
}

export const several = (count: number, one: string, many = `${one}s`) =>
  `${whole(count)} ${count === 1 ? one : many}`;
