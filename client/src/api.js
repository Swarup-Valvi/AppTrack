const API = `${import.meta.env.VITE_API_URL || ''}/api`;
export const BASE = `${API}/jobs`;

// App registers a callback here so any 401 (expired session) sends the user to the login screen.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

// The session lives in an httpOnly cookie, so every request sends credentials.
async function send(url, options = {}) {
  const res = await fetch(url, { credentials: 'include', ...options });
  if (res.status === 401 && !url.includes('/auth/login')) onUnauthorized();
  return res;
}

async function request(path = '', options = {}, base = BASE) {
  const res = await send(base + path, {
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
  const res = await send(`${BASE}/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/csv' },
    body: csvText,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Import failed (${res.status})`);
  return data;
}

const auth = (path, body) =>
  request(path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body) }, `${API}/auth`);

export const getCurrentUser = () => auth('/me').then((data) => data.user);
export const login = (credentials) => auth('/login', credentials).then((data) => data.user);
export const register = (credentials) => auth('/register', credentials).then((data) => data.user);
export const logout = () => auth('/logout', {});
