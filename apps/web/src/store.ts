import type { Meaning } from '@lie-detector/detector';
import { create } from 'zustand';
import type { Job, Loaded, Reply } from './lib/worker.ts';

export const EXAMPLES = [
  {
    id: 'coin',
    name: 'The winner',
    about: 'Made 4,200 in 250 trades',
    truth: 'The best of 200 people who tossed a coin. Turn the dial to 200.',
  },
  {
    id: 'edge',
    name: 'The patient one',
    about: 'Loses 44 of 100 trades',
    truth: 'A small advantage is built in, so this one is real.',
  },
  {
    id: 'pennies',
    name: 'The one who never loses',
    about: 'Wins 148 of 150 trades',
    truth: 'We wrote in two large losses by hand. Nobody can tell when the next one comes.',
  },
  {
    id: 'versions',
    name: 'The engineer',
    about: 'Tried 100 settings, and shows them all',
    truth: 'The prices were made with dice, so no setting can be right.',
  },
] as const;

interface Store {
  /** Text of the file, kept in case another column is chosen. */
  text: string;
  name: string;
  /** What we know about an example, because we made it. */
  truth: string;
  loaded: Loaded | undefined;
  versions: number;
  cost: number;
  error: string;
  isBusy: boolean;
  load: (name: string, job: Job) => Promise<void>;
  loadFile: (file: File) => Promise<void>;
  loadExample: (id: string) => Promise<void>;
  choose: (choice: { column?: string; meaning?: Meaning }) => Promise<void>;
  set: (change: Partial<Pick<Store, 'versions' | 'cost'>>) => void;
  close: () => void;
}

const MOST = 20 * 1024 * 1024;
let worker: Worker | undefined;

function ask(job: Job): Promise<Reply> {
  // A new file makes the last one unimportant.
  worker?.terminate();
  const mine = new Worker(new URL('./lib/worker.ts', import.meta.url), { type: 'module' });
  worker = mine;
  return new Promise((done) => {
    mine.onmessage = ({ data }: MessageEvent<Reply>) => {
      mine.terminate();
      done(data);
    };
    mine.onerror = () => done({ error: 'This file could not be read.' });
    mine.postMessage(job);
  });
}

export const useStore = create<Store>()((set, get) => ({
  text: '',
  name: '',
  truth: '',
  loaded: undefined,
  versions: 1,
  cost: 0,
  error: '',
  isBusy: false,
  set,
  close: () => set({ loaded: undefined, text: '', error: '' }),
  async load(name, job) {
    set({ isBusy: true, error: '' });
    const reply = await ask(job);
    if ('error' in reply) return set({ isBusy: false, error: reply.error });
    set({ isBusy: false, name, text: job.text, loaded: reply.loaded });
  },
  async loadFile(file) {
    if (file.size > MOST) return set({ error: 'This file is larger than 20 MB.' });
    if (/\.(xlsx?|pdf|html?|zip)$/i.test(file.name))
      return set({ error: 'Please save this as CSV first. This machine only reads plain text.' });
    set({ versions: 1, cost: 0, truth: '' });
    await get().load(file.name, { text: await file.text() });
  },
  async loadExample(id) {
    const response = await fetch(`/examples/${id}.csv`);
    const { name, truth } = EXAMPLES.find((example) => example.id === id) ?? {
      name: id,
      truth: '',
    };
    set({ versions: 1, cost: 0, truth });
    await get().load(name, { text: await response.text() });
  },
  async choose({ column, meaning }) {
    const { loaded, name, text, load } = get();
    if (loaded?.reading.kind !== 'record') return;
    await load(name, { text, column: column ?? loaded.reading.column, meaning });
  },
}));
