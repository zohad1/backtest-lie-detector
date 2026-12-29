import { useId } from 'react';
import { whole } from '../lib/words.ts';
import styles from './Dial.module.css';

interface Props {
  label: string;
  value: number;
  steps: number[];
  /** Above this, luck is enough. That part of the scale is red. */
  limit?: number | undefined;
  onChange: (value: number) => void;
}

/** A scale from 1 to very many. Every step is about twice the one before. */
export default function Dial({ label, value, steps, limit, onChange }: Props) {
  const id = useId();
  const index = Math.max(0, steps.indexOf(value));
  const last = steps.length - 1;
  const fits = limit === undefined ? last : steps.filter((step) => step <= limit).length - 1;
  const edge = fits >= last ? 100 : Math.max(0, ((fits + 0.5) / last) * 100);
  return (
    <div className={styles.dial}>
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{whole(value)}</output>
      <input
        id={id}
        type="range"
        min="0"
        max={last}
        value={index}
        aria-valuetext={whole(value)}
        style={{
          backgroundImage: `linear-gradient(90deg, var(--brass) ${edge}%, #ff6a5c ${edge}%)`,
        }}
        onChange={({ target }) => onChange(steps[Number(target.value)] ?? 1)}
      />
      <div className={styles.ends} aria-hidden="true">
        <span>{whole(steps[0] ?? 1)}</span>
        {edge < 100 && <span className={styles.red}>Luck is enough here</span>}
        <span>{whole(steps[last] ?? 1)}</span>
      </div>
    </div>
  );
}
