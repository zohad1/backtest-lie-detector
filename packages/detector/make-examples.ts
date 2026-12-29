import { mkdir, writeFile } from 'node:fs/promises';
import { check } from './src/check.ts';
import { coins, normal, pathOf, type Random, random, shapeOf } from './src/index.ts';
import { overfit } from './src/overfit.ts';

/** The records that visitors can try. All are invented, and we know the truth about each. */
const folder = new URL('../../apps/web/public/examples/', import.meta.url);

const sharpe = (results: number[]) => shapeOf(results).sharpe;

function dates(count: number, from = '2022-01-03'): string[] {
  const days: string[] = [];
  for (
    let day = new Date(`${from}T00:00Z`);
    days.length < count;
    day.setUTCDate(day.getUTCDate() + 1)
  )
    if (day.getUTCDay() % 6) days.push(day.toISOString().slice(0, 10));
  return days;
}

/** 200 people toss a coin for 250 trades. This is the best of them. */
function coin(next: Random): number[] {
  const people = Array.from({ length: 200 }, () => coins(250, next).map((r) => r * 100));
  return people.reduce((a, b) => (sharpe(b) > sharpe(a) ? b : a));
}

/** Wins 55 of 100 trades, and a little more than it loses. */
const edge = (next: Random) =>
  Array.from({ length: 800 }, () =>
    Math.round((next() < 0.55 ? 110 : -100) * (0.6 + 0.8 * next())),
  );

/** Wins nearly always. The two losses are 24 times as large. */
const pennies = (next: Random) =>
  Array.from({ length: 150 }, (_, i) =>
    Math.round((i === 61 || i === 118 ? -1200 : 50) * (0.8 + 0.4 * next())),
  );

/** One rule with 100 settings, on prices that are made with dice. So no setting can be right. */
function averages(next: Random) {
  const days = 750;
  const before = 200;
  const moves = Array.from({ length: before + days }, () => 0.01 * normal(next));
  const prices = pathOf(moves).slice(1);
  const mean = (end: number, length: number) =>
    prices.slice(end - length, end).reduce((a, b) => a + b, 0) / length;
  const columns: { name: string; results: number[] }[] = [];
  for (const short of [2, 3, 5, 8, 10, 13, 16, 20, 25, 30])
    for (const long of [40, 50, 60, 75, 90, 105, 120, 140, 160, 200])
      columns.push({
        name: `${short} and ${long} days`,
        results: Array.from({ length: days }, (_, i) => {
          const day = before + i;
          const side = mean(day, short) > mean(day, long) ? 1 : -1;
          return Math.round(side * (moves[day] ?? 0) * 1e4) / 100;
        }),
      });
  return columns;
}

const list = (name: string, results: number[]) =>
  [`Date,${name}`, ...dates(results.length).map((day, i) => `${day},${results[i]}`)].join('\n');

await mkdir(folder, { recursive: true });
const records = { coin: coin(random(8)), edge: edge(random(42)), pennies: pennies(random(2)) };
for (const [name, results] of Object.entries(records)) {
  await writeFile(new URL(`${name}.csv`, folder), `${list('Profit', results)}\n`);
  const { verdict, chance, mostVersions, total, wins, losses, signs, needed } = check(results);
  console.log(name, { verdict, chance, mostVersions, total, wins, losses, needed }, signs);
}
const columns = averages(random(12));
const lines = dates(750).map((day, i) =>
  [day, ...columns.map(({ results }) => results[i])].join(','),
);
await writeFile(
  new URL('versions.csv', folder),
  `${[['Date', ...columns.map(({ name }) => name)].join(','), ...lines].join('\n')}\n`,
);
console.time('overfit');
const { best, probability, loss, chance } = overfit(columns.map(({ results }) => results));
console.timeEnd('overfit');
const winner = columns[best];
console.log('versions', winner?.name, { probability, loss, chance }, check(winner?.results ?? []));
