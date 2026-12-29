/** Explains in one sentence what is wrong with a file. */
export class ReadingError extends Error {}

/** results: what every trade or day earned. equity: what the account was worth. */
export type Meaning = 'results' | 'equity';

export type Reading =
  | {
      kind: 'record';
      results: number[];
      benchmark?: number[];
      column: string;
      meaning: Meaning;
      /** All columns with numbers, if the guess was wrong. */
      choices: string[];
      /** Lines without a number in this column. */
      skipped: number;
    }
  | { kind: 'versions'; names: string[]; versions: number[][]; skipped: number };

const MOST_ROWS = 200_000;
const MOST_VERSIONS = 1000;

/** Splits one line, with "quoted, parts" kept together. */
function cells(line: string, delimiter: string): string[] {
  const found = [''];
  let isQuoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line.charAt(i);
    if (char === '"') {
      if (isQuoted && line[i + 1] === '"') i++;
      else {
        isQuoted = !isQuoted;
        continue;
      }
    } else if (char === delimiter && !isQuoted) {
      found.push('');
      continue;
    }
    found[found.length - 1] += char;
  }
  return found.map((cell) => cell.trim());
}

/** 1,234.5 and 1.234,5 and (12.50) and −3 % and $7. Undefined if it is not a number. */
export function toNumber(text: string, comma: ',' | '.'): number | undefined {
  let clean = text.replace(/[\s'\u00a0\u202f]/g, '').replace(/[−–]/g, '-');
  const isNegative = /^\(.+\)$/.test(clean);
  if (isNegative) clean = clean.slice(1, -1);
  clean = clean.replace(
    /^(-?)(?:[A-Z]{3}|[$€£¥₹₨])(?=[-\d.(])|(?<=[\d)])(?:[A-Z]{3}|[$€£¥₹%])$/g,
    '$1',
  );
  const thousands = comma === ',' ? '.' : ',';
  clean = clean
    .replace(new RegExp(`\\${thousands}(?=\\d{3}(?:\\D|$))`, 'g'), '')
    .replace(comma, '.');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(clean)) return undefined;
  return isNegative ? -Number(clean) : Number(clean);
}

const DATE =
  /^\d{4}[-/.]\d{1,2}|^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|^\d{1,2}[ -](jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;

/** True if the last date comes first. 05/01/2024 has two meanings, so the other dates decide. */
function isNewestFirst(dates: string[]): boolean {
  const parts = dates.map((date) => date.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(.*)$/));
  const isDayFirst = parts.some((part) => Number(part?.[1]) > 12);
  const isMonthFirst = parts.some((part) => Number(part?.[2]) > 12);
  const time = (i: number) => {
    const part = parts.at(i);
    if (!part) return Date.parse(dates.at(i) ?? '');
    if (isDayFirst === isMonthFirst) return Number.NaN;
    const [, a, b, year, rest] = part;
    return Date.parse(isDayFirst ? `${b}/${a}/${year}${rest}` : `${a}/${b}/${year}${rest}`);
  };
  return time(0) > time(-1);
}

function table(text: string) {
  const lines = text
    .replace(/^\ufeff/, '')
    .split(/\r\n|\n|\r/)
    .filter((line) => line.trim());
  if (!lines.length) throw new ReadingError('There is nothing in this file.');
  if (lines.length > MOST_ROWS)
    throw new ReadingError(`This file has more than ${MOST_ROWS.toLocaleString('en')} lines.`);
  const sample = lines.slice(0, 30);
  // The right delimiter cuts every line into the same number of parts.
  const isList = lines.every((line) => /^\s*[-+]?\d+([.,]\d+)?\s*$/.test(line));
  const score = (delimiter: string) => {
    if (isList) return 0;
    const counts = sample.map((line) => cells(line, delimiter).length);
    const usual = counts.toSorted((a, b) => a - b)[counts.length >> 1] ?? 1;
    return usual > 1 ? counts.filter((n) => n === usual).length * 100 + usual : 0;
  };
  const delimiters = ['\t', ';', ',', '|'];
  const delimiter = delimiters.reduce((a, b) => (score(b) > score(a) ? b : a));
  const parts = score(delimiter)
    ? lines.map((line) => cells(line, delimiter))
    : lines.map((l) => [l]);

  // 0,5 is only a number where commas do not separate columns.
  const values = parts.flat();
  const comma =
    delimiter !== ',' || !score(delimiter)
      ? values.some((v) => /\d,\d{1,2}\D*$|\d,\d{4,}\D*$|\d\.\d{3},\d/.test(v)) &&
        !values.some((v) => /\d\.\d{1,2}\D*$/.test(v) && !DATE.test(v))
        ? ','
        : '.'
      : '.';
  const number = (cell: string) => (DATE.test(cell) ? undefined : toNumber(cell, comma));

  const width = Math.max(...sample.map((row) => cells(row, delimiter).length));
  const first = parts[0] ?? [];
  const isValue = (cell = '') => DATE.test(cell) || number(cell) !== undefined;
  // Settings can be numbers too: "Date, 10, 20". Then the line below shows that Date is a name.
  const hasNames =
    first.some((cell) => cell !== '') &&
    (!first.some(isValue) ||
      first.some((cell, i) => cell && !isValue(cell) && isValue(parts[1]?.[i])));
  const names = Array.from(
    { length: score(delimiter) ? width : 1 },
    (_, i) => (hasNames && first[i]) || `Column ${i + 1}`,
  );
  return { names, rows: hasNames ? parts.slice(1) : parts, number };
}

const RESULT = /p\s*[&/]?\s*l\b|profit|pnl|return|gain|result|netto|gewinn/i;
const NOT_RESULT = /cum|run-?up|draw-?down|factor|target|take|stop|max|mfe|mae/i;
const EQUITY = /equity|balance|nav\b|net asset|account|portfolio|capital/i;
const BENCHMARK = /benchmark|market|index|s&p|spx|spy|buy.?(and|&).?hold/i;
const NOT_VALUE =
  /^(#|no\.?|id|ticket|order|trade ?#?|trade (no|num).*|row|index|date|time|year|month|day)$/i;

/** Finds the numbers that matter in an export of any program. */
export function read(
  text: string,
  choice: { column?: string | undefined; meaning?: Meaning | undefined } = {},
): Reading {
  const { names, number, ...rest } = table(text);
  let { rows } = rest;

  // TradingView writes two lines for each trade. The profit is on both.
  const type = names.findIndex((name) => /^type$/i.test(name));
  const isExit = (row: string[]) => /^exit/i.test(row[type] ?? '');
  if (type >= 0 && rows.some(isExit) && rows.some((row) => /^entry/i.test(row[type] ?? '')))
    rows = rows.filter(isExit);
  // Newest first is common. The order matters for a curve.
  const dated = names.findIndex(
    (_, i) => rows.length > 1 && rows.every((r) => DATE.test(r[i] ?? '')),
  );
  if (dated >= 0 && isNewestFirst(rows.map((row) => row[dated] ?? ''))) rows = rows.toReversed();

  const columns = names.map((name, i) => ({
    name,
    values: rows.map((row) => number(row[i] ?? '')),
  }));
  const useful = columns.filter(({ name, values }) => {
    const found = values.filter((v) => v !== undefined);
    return !NOT_VALUE.test(name.trim()) && found.length >= values.length * 0.5 && found.length > 1;
  });
  if (!useful.length) throw new ReadingError('No column with numbers was found in this file.');
  const hasBoth = (values: (number | undefined)[]) =>
    values.some((v) => v !== undefined && v < 0) && values.some((v) => v !== undefined && v > 0);

  const isNamed = ({ name }: { name: string }) => RESULT.test(name) && !NOT_RESULT.test(name);
  const isVersions =
    !choice.column &&
    useful.length >= 5 &&
    useful.length >= names.length - 1 &&
    useful.filter(isNamed).length !== 1 &&
    useful.every(({ values }) => hasBoth(values));
  if (isVersions) {
    if (useful.length > MOST_VERSIONS)
      throw new ReadingError(`This file has more than ${MOST_VERSIONS} versions.`);
    const full = rows
      .map((_, i) => useful.map(({ values }) => values[i]))
      .filter((row): row is number[] => row.every((v) => v !== undefined));
    return {
      kind: 'versions',
      names: useful.map(({ name }) => name),
      versions: useful.map((_, n) => full.map((row) => row[n] as number)),
      skipped: rows.length - full.length,
    };
  }

  const isEquity = (values: (number | undefined)[]) =>
    values.every((v) => v === undefined || v > 0);
  const column =
    useful.find(({ name }) => name === choice.column) ??
    // Percent before money, because an account that grows makes later trades look larger.
    useful.find((c) => isNamed(c) && /%|percent/i.test(c.name)) ??
    useful.find((c) => isNamed(c) && hasBoth(c.values)) ??
    useful.find(({ name, values }) => EQUITY.test(name) && isEquity(values)) ??
    useful.find(isNamed) ??
    useful.find(({ name, values }) => !BENCHMARK.test(name) && hasBoth(values)) ??
    useful[0];
  if (!column) throw new ReadingError('No column with numbers was found in this file.');
  const meaning =
    choice.meaning ?? (isEquity(column.values) && !isNamed(column) ? 'equity' : 'results');

  // Prices of the market say nothing next to single trades. Only what it earned does.
  const market = useful.find(
    (c) => c !== column && BENCHMARK.test(c.name) && (meaning === 'equity' || hasBoth(c.values)),
  );
  const pairs = column.values
    .map((value, i) => [value, market?.values[i]] as const)
    .filter((pair): pair is [number, number | undefined] => pair[0] !== undefined)
    .filter(([, m]) => !market || m !== undefined);
  let results = pairs.map(([value]) => value);
  let benchmark = market ? pairs.map(([, m]) => m as number) : undefined;
  const changes = (values: number[]) =>
    values.slice(1).map((value, i) => value / (values[i] as number) - 1);
  if (meaning === 'equity') {
    if (results.some((value) => value <= 0))
      throw new ReadingError(
        `"${column.name}" cannot be the value of an account, because it is not always above zero.`,
      );
    results = changes(results);
    if (benchmark)
      benchmark = benchmark.every((v) => v > 0) ? changes(benchmark) : benchmark.slice(1);
  }
  if (results.length < 4)
    throw new ReadingError(`Only ${results.length} results were found. At least four are needed.`);
  return {
    kind: 'record',
    results,
    ...(benchmark && { benchmark }),
    column: column.name,
    meaning,
    choices: useful.map(({ name }) => name),
    skipped: rows.length - pairs.length,
  };
}
