import type { Loaded } from '../../lib/worker.ts';
import { useStore } from '../../store.ts';
import RecordReport from './RecordReport.tsx';
import styles from './Report.module.css';
import VersionsReport from './VersionsReport.tsx';

export default function Report({ loaded }: { loaded: Loaded }) {
  const { name, truth } = useStore();
  return (
    <main className={styles.report}>
      <nav className={styles.nav}>
        <button type="button" className="quiet" onClick={() => history.back()}>
          Another record
        </button>
        <span>
          {name}
          {truth && `. The truth: ${truth}`}
        </span>
      </nav>
      {'overfit' in loaded ? <VersionsReport {...loaded} /> : <RecordReport {...loaded} />}

      <section className={styles.blind}>
        <h2>What this machine cannot see</h2>
        <ul>
          <li>Versions that you tried and did not mention. Ideas count too.</li>
          <li>A test that knew the future, such as prices from the end of the day at noon.</li>
          <li>Prices at which nobody would have traded, and companies that no longer exist.</li>
          <li>A market that went up anyway, unless the file has a column for it.</li>
        </ul>
      </section>
    </main>
  );
}
