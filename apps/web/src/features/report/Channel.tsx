import type { ReactNode } from 'react';
import styles from './Channel.module.css';

interface Props {
  question: string;
  isBad: boolean;
  /** A small drawing that belongs to the answer. */
  trace: ReactNode;
  children: ReactNode;
}

/** One pen of the machine: a question, what it draws, and the answer. */
export default function Channel({ question, isBad, trace, children }: Props) {
  return (
    <li className={styles.channel} data-bad={isBad}>
      <h3>{question}</h3>
      <div className={styles.trace}>{trace}</div>
      <div className={styles.answer}>
        <strong>{isBad ? 'Look at this' : 'Nothing unusual'}</strong>
        <p>{children}</p>
      </div>
    </li>
  );
}

const WIDTH = 480;
const HEIGHT = 90;

/** Lines that share one scale. The last one is the important one. */
export function Lines({ paths, isBad }: { paths: number[][]; isBad: boolean }) {
  const all = paths.flat();
  const low = Math.min(0, ...paths.map((path) => Math.min(...path)));
  const high = Math.max(0, ...paths.map((path) => Math.max(...path)));
  const y = (value: number) => 5 + ((high - value) / (high - low || 1)) * (HEIGHT - 10);
  if (!all.length) return null;
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <path className={styles.zero} d={`M0 ${y(0)}H${WIDTH}`} />
      {paths.map((path, n) => (
        <path
          key={n}
          className={n === paths.length - 1 ? (isBad ? styles.bad : styles.main) : styles.other}
          d={`M${path.map((v, i) => `${((i / (path.length - 1)) * WIDTH).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}`}
        />
      ))}
    </svg>
  );
}

/** Every result as one beat, up or down. */
export function Beats({ results, isBad }: { results: number[]; isBad: boolean }) {
  const high = Math.max(0, ...results);
  const low = Math.min(0, ...results);
  const y = (value: number) => 5 + ((high - value) / (high - low || 1)) * (HEIGHT - 10);
  const worst = results.indexOf(low);
  const beat = (value: number, i: number) => {
    const x = ((i + 0.5) / results.length) * WIDTH;
    return `M${x.toFixed(1)} ${y(0).toFixed(1)}V${y(value).toFixed(1)}`;
  };
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <path className={styles.zero} d={`M0 ${y(0)}H${WIDTH}`} />
      <path className={styles.beat} d={results.map(beat).join('')} />
      {isBad && <path className={styles.bad} d={beat(low, worst)} />}
    </svg>
  );
}

/** How much of a bar is filled. */
export function Bar({ part, isBad }: { part: number; isBad: boolean }) {
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <path className={styles.zero} d={`M0 ${HEIGHT / 2}H${WIDTH}`} />
      <path
        className={isBad ? styles.badBar : styles.bar}
        d={`M0 ${HEIGHT / 2}H${Math.min(1, part) * WIDTH}`}
      />
    </svg>
  );
}
