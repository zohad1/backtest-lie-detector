import {
  chanceOfBest,
  check,
  coins,
  pathOf,
  type Random,
  random,
  shapeOf,
} from '@lie-detector/detector';
import { useMemo, useState } from 'react';
import Dial from '../../kit/Dial.tsx';
import Strip from '../../kit/Strip.tsx';
import { amount, outOf } from '../../lib/words.ts';
import Load from './Load.tsx';
import styles from './Start.module.css';

const PEOPLE = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

/** A thousand people toss a coin for 250 trades. The best so far is known after each of them. */
function tossAll(next: Random) {
  const all = Array.from({ length: 1000 }, () => coins(250, next).map((r) => r * 100));
  const paths = all.map(pathOf);
  let best = 0;
  const bests = all.map((results, i) => {
    if (shapeOf(results).sharpe > shapeOf(all[best] ?? []).sharpe) best = i;
    return best;
  });
  return { all, paths, bests };
}

export default function Start() {
  const [seed, setSeed] = useState(16);
  const [people, setPeople] = useState(200);
  const { all, paths, bests } = useMemo(() => tossAll(random(seed)), [seed]);
  const best = bests[people - 1] ?? 0;
  const results = all[best] ?? [];
  const others = useMemo(() => paths.slice(0, people), [paths, people]);
  const { total, chance } = useMemo(() => check(results), [results]);
  const own = paths[best] ?? [];

  return (
    <main>
      <section className={styles.top}>
        <div className={styles.words}>
          <h1>Skill, or a lucky coin?</h1>
          <p>
            {people === 1 ? 'One person tosses' : `${people.toLocaleString('en')} people toss`} a
            coin for 250 trades. {people === 1 ? 'This is' : 'Red is the best of them, with'}{' '}
            <strong>{amount(total)}</strong>. {people > 1 && 'Only this one writes a book.'}
          </p>
        </div>
        <div className={styles.paper}>
          <Strip
            others={others}
            own={own}
            isRed
            run={seed}
            label={`Lines of ${people} people who toss a coin. The best one ends at ${amount(total)}.`}
          />
        </div>
      </section>

      <section className={styles.machine} aria-label="Try it with coins">
        <Dial label="People who toss a coin" value={people} steps={PEOPLE} onChange={setPeople} />
        <dl className={styles.claims}>
          <div>
            <dt>What the winner says</dt>
            <dd>
              Only <strong>{outOf(chance)}</strong> get this by luck.
            </dd>
          </div>
          <div>
            <dt>What the winner leaves out</dt>
            <dd>
              With {people === 1 ? 'one try' : `the best of ${people.toLocaleString('en')}`}, it is{' '}
              <strong>{outOf(chanceOfBest(chance, people))}</strong>
            </dd>
          </div>
        </dl>
        <button type="button" className={styles.toss} onClick={() => setSeed(seed + 1)}>
          Toss again
        </button>
      </section>

      <Load />
    </main>
  );
}
