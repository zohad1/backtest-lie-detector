import { useState } from 'react';
import { EXAMPLES, useStore } from '../../store.ts';
import styles from './Load.module.css';

export default function Load() {
  const { loadFile, loadExample, isBusy, error } = useStore();
  const [isOver, setOver] = useState(false);
  return (
    <section className={styles.load} aria-label="Test a record">
      <div>
        <h2>Now test yours</h2>
        <p>
          A CSV from TradingView, MetaTrader, your broker or your own code. One line for each trade
          or day, with its result. It stays on this device.
        </p>
        <label
          className={styles.drop}
          data-over={isOver}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            const [file] = event.dataTransfer.files;
            if (file) void loadFile(file);
          }}
        >
          <strong>Drop a file, or choose one</strong>
          <input
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/plain"
            onChange={({ target }) => {
              const [file] = target.files ?? [];
              if (file) void loadFile(file);
              target.value = '';
            }}
          />
        </label>
        <p role="status">{isBusy && 'Reading…'}</p>
        <p role="alert" className={styles.error}>
          {error}
        </p>
      </div>
      <div>
        <h2>Or question one of these</h2>
        <ul className={styles.people}>
          {EXAMPLES.map(({ id, name, about }) => (
            <li key={id}>
              <button type="button" disabled={isBusy} onClick={() => void loadExample(id)}>
                <strong>{name}</strong>
                <span>{about}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
