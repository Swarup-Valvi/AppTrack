export default function Sidebar({ user, onLogout }) {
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
      <button className="nav-item logout" onClick={onLogout} title={`Log out ${user.email}`} aria-label={`Log out ${user.email}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
      </button>
    </aside>
  );
}
