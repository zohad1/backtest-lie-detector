import {
  check,
  luckyPaths,
  type Meaning,
  netOf,
  type Overfit,
  overfit,
  pathOf,
  type Reading,
  ReadingError,
  read,
} from '@lie-detector/detector';
import { thin } from './thin.ts';

export interface Job {
  text: string;
  column?: string | undefined;
  meaning?: Meaning | undefined;
}

export type Loaded =
  | { reading: Extract<Reading, { kind: 'record' }>; lucky: number[][] }
  | {
      reading: Extract<Reading, { kind: 'versions' }>;
      overfit: Overfit;
      paths: number[][];
    };

export type Reply = { loaded: Loaded } | { error: string };

function load({ text, column, meaning }: Job): Loaded {
  const reading = read(text, { column, meaning });
  if (reading.kind === 'record') {
    // Throws if nothing can be said about it.
    check(reading.results, { benchmark: reading.benchmark });
    const net = netOf(reading.results, { benchmark: reading.benchmark });
    return { reading, lucky: luckyPaths(thin(net), 120) };
  }
  const { versions } = reading;
  return {
    reading,
    overfit: overfit(versions),
    paths: versions.slice(0, 200).map((version) => pathOf(thin(version))),
  };
}

addEventListener('message', ({ data }: MessageEvent<Job>) => {
  let reply: Reply;
  try {
    reply = { loaded: load(data) };
  } catch (error) {
    const isExpected = error instanceof ReadingError || error instanceof RangeError;
    reply = { error: isExpected ? error.message : 'This file could not be read.' };
  }
  postMessage(reply);
});
