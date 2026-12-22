export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="logo" aria-label="AppTrack">AT</div>
      <span className="nav-item active" title="Board" aria-current="page">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="4" width="5" height="16" rx="1" />
          <rect x="10" y="4" width="5" height="10" rx="1" />
          <rect x="17" y="4" width="4" height="13" rx="1" />
        </svg>
      </span>
    </aside>
  );
}
