export const BASE = `${import.meta.env.VITE_API_URL || ''}/api/jobs`;

async function request(path = '', options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.message || `Request failed (${res.status})`);
    error.fields = data.errors || {};
    throw error;
  }
  return data;
}

export const getJobs = (search = '') => request(search ? `?search=${encodeURIComponent(search)}` : '');
export const createJob = (job) => request('', { method: 'POST', body: JSON.stringify(job) });
export const updateJob = (id, changes) => request(`/${id}`, { method: 'PUT', body: JSON.stringify(changes) });
export const deleteJob = (id) => request(`/${id}`, { method: 'DELETE' });
