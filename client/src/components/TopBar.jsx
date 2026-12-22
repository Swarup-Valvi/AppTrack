import { BASE } from '../api.js';
import ImportButton from './ImportButton.jsx';
import AccountMenu from './AccountMenu.jsx';

export default function TopBar({ search, onSearch, sort, onSort, onAdd, onImport, user, onLogout }) {
  return (
    <header className="topbar">
      <h1>Applications</h1>
      <input
        className="search"
        type="search"
        placeholder="Search company or role…"
        aria-label="Search by company or role"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
      />
      <select className="sort-select" aria-label="Sort jobs" value={sort} onChange={(e) => onSort(e.target.value)}>
        <option value="newest">Newest first</option>
        <option value="company">Company A–Z</option>
        <option value="followup">Follow-up date</option>
      </select>
      <ImportButton onImport={onImport} />
      <a className="btn" href={`${BASE}/export.csv`} download="apptrack.csv">Export CSV</a>
      <button className="btn primary" onClick={onAdd}>+ Add job</button>
      <AccountMenu user={user} onLogout={onLogout} />
    </header>
  );
}
