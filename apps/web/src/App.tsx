import { useEffect } from 'react';
import styles from './App.module.css';
import Report from './features/report/Report.tsx';
import Start from './features/start/Start.tsx';
import { useStore } from './store.ts';

export default function App() {
  const loaded = useStore((state) => state.loaded);
  const close = useStore((state) => state.close);
  const isOpen = Boolean(loaded);

  // The report is a step in the history, so that "back" leads to the start.
  useEffect(() => {
    if (!isOpen) return;
    if (location.hash !== '#report') history.pushState(null, '', '#report');
    scrollTo(0, 0);
    addEventListener('popstate', close);
    return () => removeEventListener('popstate', close);
  }, [isOpen, close]);

  return (
    <div className={styles.page}>
      {loaded ? <Report loaded={loaded} /> : <Start />}
      <footer className={styles.footer}>
        <p>
          This looks at the past only. It is not investment advice, and a record that passes can
          still lose everything.
        </p>
        <a href="https://github.com/zohad1/backtest-lie-detector">Source code and method</a>
      </footer>
    </div>
  );
}
