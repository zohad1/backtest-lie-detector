import { describe, expect, test } from 'vitest';
import { read, toNumber } from '../src/read.ts';

const results = (text: string, choice = {}) => {
  const reading = read(text, choice);
  if (reading.kind !== 'record') throw new Error('Not a record');
  return reading;
};

test.each([
  ['1234.5', '.', 1234.5],
  ['1,234.50', '.', 1234.5],
  ['1.234,50', ',', 1234.5],
  ['1 234,5', ',', 1234.5],
  ["1'234.5", '.', 1234.5],
  ['(12.50)', '.', -12.5],
  ['($1,200)', '.', -1200],
  ['−3 %', '.', -3],
  ['-$7', '.', -7],
  ['$-7', '.', -7],
  ['+0.4%', '.', 0.4],
  ['7 USD', '.', 7],
  ['.5', '.', 0.5],
  ['1e-3', '.', 0.001],
  ['', '.', undefined],
  ['n/a', '.', undefined],
  ['2024-01-05', '.', undefined],
  ['12:30', '.', undefined],
] as const)('%s', (text, comma, value) => {
  expect(toNumber(text, comma)).toBe(value);
});

describe('exports of programs', () => {
  test('TradingView: two lines for each trade, percent before money', () => {
    const text = `\ufeffTrade #,Type,Signal,Date/Time,Price USD,Contracts,Profit USD,Profit %,Cum. Profit USD,Run-up USD
1,Entry Long,Long,2024-01-02 10:00,100,1,"1,010.00",10.1,1010,1200
1,Exit Long,Close,2024-01-03 10:00,110,1,"1,010.00",10.1,1010,1200
2,Entry Short,Short,2024-01-04 10:00,110,1,-500.00,-5,510,20
2,Exit Short,Close,2024-01-05 10:00,115,1,-500.00,-5,510,20
3,Entry Long,Long,2024-01-06 10:00,100,1,200.00,2,710,20
3,Exit Long,Close,2024-01-07 10:00,102,1,200.00,2,710,20
4,Entry Long,Long,2024-01-08 10:00,100,1,100.00,1,810,20
4,Exit Long,Close,2024-01-09 10:00,101,1,100.00,1,810,20`;
    expect(results(text)).toMatchObject({
      column: 'Profit %',
      results: [10.1, -5, 2, 1],
      skipped: 0,
    });
    expect(results(text, { column: 'Profit USD' }).results).toEqual([1010, -500, 200, 100]);
  });
  test('MetaTrader: semicolons or tabs, and spaces in numbers', () => {
    const text = `Time\tDeal\tSymbol\tType\tVolume\tPrice\tCommission\tSwap\tProfit\tBalance
2024.01.02 10:00\t1\tEURUSD\tbuy\t0.10\t1.1\t-0.5\t0\t1 200.50\t11 200.50
2024.01.03 10:00\t2\tEURUSD\tsell\t0.10\t1.1\t-0.5\t0\t-30.25\t11 170.25
2024.01.04 10:00\t3\tEURUSD\tsell\t0.10\t1.1\t-0.5\t0\t12.00\t11 182.25
2024.01.05 10:00\t4\tEURUSD\tsell\t0.10\t1.1\t-0.5\t0\t-3.00\t11 179.25`;
    expect(results(text)).toMatchObject({ column: 'Profit', results: [1200.5, -30.25, 12, -3] });
  });
  test('decimal commas', () => {
    expect(
      results('Datum;Gewinn\n01.02.2024;1.234,5\n02.02.2024;-3,25\n03.02.2024;1\n04.02.2024;2'),
    ).toMatchObject({ results: [1234.5, -3.25, 1, 2] });
  });
  test('the value of an account becomes changes', () => {
    const reading = results(
      'Date,Equity\n2024-01-01,100\n2024-01-02,110\n2024-01-03,99\n2024-01-04,99\n2024-01-05,198',
    );
    expect(reading.meaning).toBe('equity');
    expect(reading.results.map((r) => Math.round(r * 100))).toEqual([10, -10, 0, 100]);
  });
  test('newest first is turned round', () => {
    expect(
      results('Date,Return\n2024-01-04,4\n2024-01-03,3\n2024-01-02,-2\n2024-01-01,1').results,
    ).toEqual([1, -2, 3, 4]);
  });
  test('days and months are not mixed up', () => {
    const order = (...dates: string[]) =>
      results(['Date,Return', ...dates.map((date, i) => `${date},${i ? i : -1}`)].join('\n'))
        .results;
    // 5 January to 13 February, although 05/01 could also be the first of May.
    expect(order('05/01/2024', '20/01/2024', '01/02/2024', '02/02/2024')).toEqual([-1, 1, 2, 3]);
    expect(order('02.02.2024', '01.02.2024', '20.01.2024', '05.01.2024')).toEqual([3, 2, 1, -1]);
    expect(order('02/20/2024', '02/01/2024', '01/20/2024', '01/05/2024')).toEqual([3, 2, 1, -1]);
    expect(order('05/01/2024', '04/01/2024', '03/01/2024', '02/01/2024')).toEqual([-1, 1, 2, 3]);
  });
  test('names of columns that look like numbers or dates', () => {
    const lines = ['1,-2,3,-4,5', '-1,2,-3,4,-5', '1,2,3,4,5', '2,2,2,2,2'];
    const file = (names: string) =>
      read([names, ...lines.map((line, i) => `2024-01-0${i + 1},${line}`)].join('\n'));
    expect(file('Date,2 and 40 days,3 and 40 days,a,b,c')).toMatchObject({
      names: ['2 and 40 days', '3 and 40 days', 'a', 'b', 'c'],
    });
    expect(file('Date,10,20,30,40,50')).toMatchObject({ names: ['10', '20', '30', '40', '50'] });
    expect(results('Result\n12 EUR\n-3 EUR\n4 EUR\n5 EUR').results).toEqual([12, -3, 4, 5]);
  });
  test('a market beside it', () => {
    const daily =
      'Date,Return,Benchmark return\n2024-01-01,1,2\n2024-01-02,-1,\n2024-01-03,2,1\n2024-01-04,3,-1\n2024-01-05,3,0';
    expect(results(daily)).toMatchObject({
      results: [1, 2, 3, 3],
      benchmark: [2, 1, -1, 0],
      skipped: 1,
    });
    expect(
      results('Balance,SPX\n100,10\n110,11\n121,11\n121,22\n242,22').benchmark?.map((r) =>
        Math.round(r * 10),
      ),
    ).toEqual([1, 0, 10, 0]);
    expect(results('Profit,Market price\n1,10\n-2,11\n3,12\n4,13').benchmark).toBeUndefined();
  });
  test('just numbers', () => {
    expect(results('1\n-2\n3.5\n4').results).toEqual([1, -2, 3.5, 4]);
    expect(results('0,5\n-0,25\n1\n2').results).toEqual([0.5, -0.25, 1, 2]);
  });
  test('many versions side by side', () => {
    const lines = Array.from({ length: 6 }, (_, i) => [
      `2024-01-0${i + 1}`,
      ...[1, 2, 3, 4, 5].map((n) => (i % 2 ? n : -n)),
    ]);
    const reading = read(['Date,a,b,c,d,e', ...lines.map((line) => line.join(','))].join('\n'));
    expect(reading).toMatchObject({ kind: 'versions', names: ['a', 'b', 'c', 'd', 'e'] });
    if (reading.kind === 'versions') expect(reading.versions[1]).toEqual([-2, 2, -2, 2, -2, 2]);
  });
});

test.each([
  ['', /nothing in this file/],
  ['hello\nworld', /No column with numbers/],
  ['Profit\n1\n-2', /Only 2 results/],
  ['Balance\n1\n-2\n3\n4\n5', /cannot be the value/, { meaning: 'equity' as const }],
])('%j is explained', (text, message, choice?: { meaning: 'equity' }) => {
  expect(() => read(text, choice)).toThrow(message);
});
