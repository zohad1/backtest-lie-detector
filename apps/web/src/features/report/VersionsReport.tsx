import { type Overfit, pathOf, type Reading } from '@lie-detector/detector';
import { useMemo } from 'react';
import Strip from '../../kit/Strip.tsx';
import { thin } from '../../lib/thin.ts';
import { amount, outOf, percent, several, whole } from '../../lib/words.ts';
import styles from './Report.module.css';

const SIZE = 440;

/** Every dot is one way to split the time: how good the winner was, and what came after. */
function Splits({ pairs }: { pairs: Overfit['pairs'] }) {
  const most = Math.max(...pairs.flat().map(Math.abs)) * 1.05;
  const x = (value: number) => ((value / most + 1) / 2) * SIZE;
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={styles.splits} aria-hidden="true">
      <rect y={SIZE / 2} width={SIZE} height={SIZE / 2} />
      <path d={`M0 ${SIZE / 2}H${SIZE}M${SIZE / 2} 0V${SIZE}`} />
      {pairs.map(([before, after]) => (
        <circle
          key={`${before} ${after}`}
          cx={x(before)}
          cy={SIZE - x(after)}
          r="4"
          data-lost={after < 0}
        />
      ))}
    </svg>
  );
}

interface Props {
  reading: Extract<Reading, { kind: 'versions' }>;
  overfit: Overfit;
  paths: number[][];
}

export default function VersionsReport({ reading, overfit, paths }: Props) {
  const { names, versions } = reading;
  const { best, probability, loss, chance, splits, pairs } = overfit;
  const own = useMemo(() => pathOf(thin(versions[best] ?? [])), [versions, best]);
  const total = own.at(-1) ?? 0;
  const isLucky = chance >= 0.05;
  const title =
    total <= 0
      ? 'Not even the best one made money'
      : isLucky
        ? 'The best one is just the luckiest'
        : 'The best one is more than lucky';
  return (
    <>
      <header className={styles.verdict} data-verdict={isLucky ? 'luck' : 'more'}>
        <h1>{title}</h1>
        <p>
          {whole(names.length)} versions, and “{names[best]}” made the most of its risk. If none of
          them had any skill, the best one would look this good in {outOf(chance)} cases.
        </p>
      </header>
      <div className={styles.paper}>
        <Strip
          others={paths}
          own={own}
          isRed={isLucky || total <= 0}
          label={`Lines of ${paths.length} versions. The best one ends at ${amount(total)}.`}
        />
        <p>Thin lines: the other versions</p>
      </div>
      <section className={styles.choice}>
        <div>
          <h2>Would you have chosen well?</h2>
          <p>
            We cut the time in two halves, in {whole(splits)} ways. In one half we choose the
            winner, as you did. In the other half we look what it does.
          </p>
          <dl className={styles.numbers}>
            <div>
              <dt>It lands in the lower half</dt>
              <dd>{percent(probability)}</dd>
            </div>
            <div>
              <dt>It loses money</dt>
              <dd>{percent(loss)}</dd>
            </div>
          </dl>
          <p>
            {probability > 0.4
              ? 'A version that you pick blindly lands there half of the time. So the choice was worth nothing.'
              : probability > 0.1
                ? 'A blind choice would land there half of the time. This one is better, but not safe.'
                : 'A blind choice would land there half of the time. So the choice was worth something.'}{' '}
            The first number is known as the Probability of Backtest Overfitting.
          </p>
          <p>
            All {several(names.length, 'version')} must be in the file, also the bad ones. Or the
            numbers look better than they are.
          </p>
        </div>
        <figure>
          <Splits pairs={pairs} />
          <figcaption>
            To the right: how good the winner was. Upwards: what came after. Dots in the dark part
            lost money.
          </figcaption>
        </figure>
      </section>
    </>
  );
}
