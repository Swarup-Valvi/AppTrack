import { useEffect, useState } from 'react';
import * as api from './api.js';
import Sidebar from './components/Sidebar.jsx';
import BoardPage from './components/BoardPage.jsx';
import AuthPage from './components/AuthPage.jsx';

// Decides between the login screen and the board, based on the session cookie.
export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking, null = logged out

  useEffect(() => {
    api.setUnauthorizedHandler(() => setUser(null));
    api.getCurrentUser().then(setUser).catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    await api.logout().catch(() => {}); // the cookie is gone either way once the server answers
    setUser(null);
  }

  if (user === undefined) return <p className="muted padded">Loading…</p>;
  if (!user) return <AuthPage onAuth={setUser} />;

  return (
    <div className="app">
      <Sidebar user={user} onLogout={handleLogout} />
      {/* key: a different user gets a fresh board with no leftover state */}
      <BoardPage key={user._id} />
    </div>
  );
}
