export default function TopBar({ search, onSearch, onAdd }) {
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
      <button className="btn primary" onClick={onAdd}>+ Add job</button>
    </header>
  );
}
