import { useEffect, useState } from 'react';
import * as api from './api.js';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import Board from './components/Board.jsx';
import JobModal from './components/JobModal.jsx';

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // null = closed; otherwise { job } for editing or { status } for a new job
  const [modal, setModal] = useState(null);

  // Debounce search so we don't call the API on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      api
        .getJobs(search.trim(), sort)
        .then(setJobs)
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [search, sort]);

  async function moveJob(id, status) {
    const previous = jobs;
    setJobs((list) => list.map((job) => (job._id === id ? { ...job, status } : job)));
    try {
      const saved = await api.updateJob(id, { status });
      setJobs((list) => list.map((job) => (job._id === id ? saved : job)));
    } catch (err) {
      setJobs(previous); // roll back the optimistic move
      setError(`Could not move card: ${err.message}`);
    }
  }

  async function saveJob(data) {
    const editing = modal.job;
    const saved = editing ? await api.updateJob(editing._id, data) : await api.createJob(data);
    setJobs((list) => (editing ? list.map((job) => (job._id === saved._id ? saved : job)) : [saved, ...list]));
    setModal(null);
  }

  async function removeJob(job) {
    if (!window.confirm(`Delete ${job.role} at ${job.company}?`)) return;
    try {
      await api.deleteJob(job._id);
      setJobs((list) => list.filter((j) => j._id !== job._id));
    } catch (err) {
      setError(`Could not delete: ${err.message}`);
    }
  }

  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <TopBar search={search} onSearch={setSearch} sort={sort} onSort={setSort} onAdd={() => setModal({ status: 'Wishlist' })} />
        {error && (
          <div className="alert" role="alert">
            {error}
            <button className="link-button" onClick={() => setError('')}>Dismiss</button>
          </div>
        )}
        {loading ? (
          <p className="muted padded">Loading…</p>
        ) : (
          <Board
            jobs={jobs}
            onMove={moveJob}
            onAdd={(status) => setModal({ status })}
            onEdit={(job) => setModal({ job })}
            onDelete={removeJob}
          />
        )}
      </main>
      {modal && (
        <JobModal job={modal.job} defaultStatus={modal.status} onSave={saveJob} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
