import {
  check,
  type Meaning,
  type Overfit,
  overfit,
  type Report,
  read,
  type Settings,
} from '@lie-detector/detector';

export interface Question extends Omit<Settings, 'benchmark'> {
  csv: string;
  column?: string;
  meaning?: Meaning;
}

export type Answer =
  | ({ kind: 'record'; column: string; meaning: Meaning; skipped: number } & Report)
  | {
      kind: 'versions';
      skipped: number;
      best: string;
      overfit: Omit<Overfit, 'pairs' | 'best'>;
      /** The best version, as if it had been the only one. */
      report: Report;
    };

/** Reads the file and checks it. Throws a ReadingError or a RangeError if the file is not usable. */
export function answer({ csv, column, meaning, ...settings }: Question): Answer {
  const reading = read(csv, { column, meaning });
  if (reading.kind === 'record') {
    const { kind, results, benchmark, skipped } = reading;
    const report = check(results, { ...settings, benchmark });
    return { kind, column: reading.column, meaning: reading.meaning, skipped, ...report };
  }
  const { best, pairs: _, ...rest } = overfit(reading.versions);
  return {
    kind: 'versions',
    skipped: reading.skipped,
    best: reading.names[best] ?? '',
    overfit: rest,
    report: check(reading.versions[best] ?? [], settings),
  };
}
