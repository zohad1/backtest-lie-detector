import { check, netOf, pathOf, type Reading, type Report } from '@lie-detector/detector';
import { type ReactNode, useMemo } from 'react';
import Dial from '../../kit/Dial.tsx';
import Strip from '../../kit/Strip.tsx';
import { thin } from '../../lib/thin.ts';
import { amount, outOf, percent, several, whole } from '../../lib/words.ts';
import { useStore } from '../../store.ts';
import Channel, { Bar, Beats, Lines } from './Channel.tsx';
import styles from './Report.module.css';

const VERSIONS = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000];

function verdictOf({ verdict, versions, mostVersions }: Report): { title: string; why: ReactNode } {
  const best = versions > 1 ? ` as the best of ${whole(versions)} versions` : '';
  switch (verdict) {
    case 'lost':
      return { title: 'It lost money', why: 'So there is no success to explain.' };
    case 'unknown':
      return {
        title: 'Nobody can know yet',
        why: 'That takes at least 30 results, with five wins and five losses among them. As long as the large losses are missing, every record looks good.',
      };
    case 'luck':
      return {
        title: 'Luck is enough to explain this',
        why: `Traders without any skill do this well too often${best}. That does not prove that there is no skill. It shows that nobody can tell.`,
      };
    case 'more':
      return {
        title: 'Luck alone hardly explains this',
        why:
          mostVersions >= 1e6
            ? 'Even if you tried a million versions.'
            : `If it is true that you tried no more than ${several(mostVersions, 'version')}. With more, luck is enough.`,
      };
  }
}

interface Props {
  reading: Extract<Reading, { kind: 'record' }>;
  lucky: number[][];
}

export default function RecordReport({ reading, lucky }: Props) {
  const { versions, cost, set, choose, isBusy, error } = useStore();
  const { results, benchmark, column, choices, meaning, skipped } = reading;
  const net = useMemo(() => netOf(results, { cost, benchmark }), [results, cost, benchmark]);
  const report = useMemo(
    () => check(results, { versions, cost, benchmark }),
    [results, versions, cost, benchmark],
  );
  const drawn = useMemo(() => thin(net), [net]);
  const own = useMemo(() => pathOf(drawn), [drawn]);
  const without = useMemo(() => {
    const fifth = net.toSorted((a, b) => b - a)[4] ?? 0;
    let left = 5;
    return pathOf(thin(net.map((r) => (r >= fifth && left-- > 0 ? 0 : r))));
  }, [net]);

  const { verdict, total, wins, losses, chance, chanceOfBest, mostVersions, needed, signs } =
    report;
  const { title, why } = verdictOf(report);
  const [before, after] = signs.fading.halves;
  // Changes of an account are fractions. People expect percentages.
  const unit = (value: number) =>
    meaning === 'equity' ? `${amount(value * 100)}%` : amount(value);
  const isKnown = verdict === 'luck' || verdict === 'more';

  return (
    <>
      <header className={styles.verdict} data-verdict={verdict}>
        <h1>{title}</h1>
        <p role="status">{why}</p>
      </header>

      <div className={styles.paper}>
        <Strip
          others={lucky}
          own={own}
          run={column + meaning}
          isRed={verdict !== 'more'}
          label={`The record ends at ${unit(total)}. Around it are 120 records that are made of luck only.`}
        />
        <p>Thin lines: the same ups and downs, without any skill</p>
      </div>

      <section className={styles.machine} aria-label="Questions">
        <Dial
          label="How many versions did you try before this one?"
          value={versions}
          steps={VERSIONS}
          limit={isKnown ? mostVersions : undefined}
          onChange={(versions) => set({ versions })}
        />
        <dl className={styles.dials}>
          <div>
            <dt>Without any skill, this well or better</dt>
            <dd>{outOf(chance)}</dd>
          </div>
          <div>
            <dt>As the best of {several(versions, 'version')}</dt>
            <dd>{outOf(chanceOfBest)}</dd>
          </div>
        </dl>
      </section>

      <section className={styles.file} aria-label="Your file">
        <dl>
          <div>
            <dt>Result</dt>
            <dd>{unit(total)}</dd>
          </div>
          <div>
            <dt>Won and lost</dt>
            <dd>
              {whole(wins)} : {whole(losses)}
            </dd>
          </div>
        </dl>
        <div className={styles.fields}>
          <label>
            Column
            <select
              value={column}
              disabled={isBusy}
              onChange={({ target }) => void choose({ column: target.value })}
            >
              {choices.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            It shows
            <select
              value={meaning}
              disabled={isBusy}
              onChange={({ target }) =>
                void choose({ meaning: target.value === 'equity' ? 'equity' : 'results' })
              }
            >
              <option value="results">what each one earned</option>
              <option value="equity">what the account was worth</option>
            </select>
          </label>
          <label>
            Take off for costs, each
            <input
              type="number"
              min="0"
              step="any"
              value={cost || ''}
              placeholder="0"
              onChange={({ target }) => set({ cost: Math.max(0, Number(target.value) || 0) })}
            />
          </label>
        </div>
        <p role="alert">{error}</p>
        {(skipped > 0 || benchmark) && (
          <p>
            {skipped > 0 && `${several(skipped, 'line')} without a number was left out. `}
            {benchmark && 'What the market earned at the same time is taken off.'}
          </p>
        )}
      </section>

      <section className={styles.channels}>
        <h2>Five more questions</h2>
        <ul>
          <Channel
            question="Does it hang on a few good days?"
            isBad={signs.few.isBad}
            trace={<Lines paths={[own, without]} isBad={signs.few.isBad} />}
          >
            {total <= 0
              ? 'There is no profit that could hang on them.'
              : signs.few.isBad
                ? `Without the best ${several(signs.few.best, 'result')}, nothing is left.`
                : `The dark line is without the best five. It takes ${whole(signs.few.best)} of them to lose the whole profit.`}
          </Channel>
          <Channel
            question="Is a large loss hiding?"
            isBad={signs.pennies.isBad}
            trace={<Beats results={drawn} isBad={signs.pennies.isBad} />}
          >
            The worst loss takes {signs.pennies.winsPerWorst.toFixed(1)} average wins to earn back.
            {signs.pennies.isBad && ' Records like this look perfect until the next one comes.'}
          </Channel>
          <Channel
            question="Does it still work?"
            isBad={signs.fading.isBad}
            trace={
              <Lines
                paths={[
                  [0, (before + after) / 2, before + after],
                  [0, before, before + after],
                ]}
                isBad={signs.fading.isBad}
              />
            }
          >
            On average {unit(before)} in the first half, and {unit(after)} in the second.
          </Channel>
          <Channel
            question="Does it count things twice?"
            isBad={signs.smooth.isBad}
            trace={
              <Bar part={signs.smooth.worth / report.shape.count} isBad={signs.smooth.isBad} />
            }
          >
            {signs.smooth.isBad
              ? `Good results follow good ones, so ${whole(report.shape.count)} results only say as much as ${whole(signs.smooth.worth)}. This is part of the verdict.`
              : 'One result says little about the next. So each of them counts in full.'}
          </Channel>
          <Channel
            question="Is it long enough?"
            isBad={needed === null || needed > report.shape.count}
            trace={
              <Bar
                part={needed === null ? 0 : report.shape.count / needed}
                isBad={needed === null || needed > report.shape.count}
              />
            }
          >
            {needed === null
              ? 'Without a profit, no length is enough.'
              : `At this pace, luck is ruled out after ${several(needed, 'result')}. You have ${whole(report.shape.count)}.`}
          </Channel>
        </ul>
        <p className={styles.known}>
          Deflated Sharpe Ratio, for those who know it: {percent(report.deflatedSharpe)}.{' '}
          <a href="https://github.com/zohad1/backtest-lie-detector/blob/main/docs/how-it-works.md">
            How all of this is calculated
          </a>
        </p>
      </section>
    </>
  );
}
