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

export const getJobs = (search = '', sort = 'newest') => {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (sort && sort !== 'newest') params.set('sort', sort);
  const qs = params.toString();
  return request(qs ? `?${qs}` : '');
};
export const createJob = (job) => request('', { method: 'POST', body: JSON.stringify(job) });
export const updateJob = (id, changes) => request(`/${id}`, { method: 'PUT', body: JSON.stringify(changes) });
export const deleteJob = (id) => request(`/${id}`, { method: 'DELETE' });

// Sends the raw CSV text; the server parses and validates each row.
export async function importJobs(csvText) {
  const res = await fetch(`${BASE}/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/csv' },
    body: csvText,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Import failed (${res.status})`);
  return data;
}
