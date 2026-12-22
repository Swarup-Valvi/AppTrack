import { colorFor } from '../constants.js';

export default function StatusHistory({ history }) {
  if (!history?.length) return null;
  return (
    <section>
      <h3 className="section-title">Status history</h3>
      <ol className="history">
        {history.map((entry, i) => (
          <li key={i}>
            <span className="dot" style={{ background: colorFor(entry.status) }} aria-hidden="true" />
            <strong>{entry.status}</strong>
            <span className="muted">
              {new Date(entry.changedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
