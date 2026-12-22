import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';

// Fake fetch: answers by URL so App, AuthPage and BoardPage run unchanged.
function mockApi({ loggedIn, jobs = [], loginOk = true }) {
  return vi.fn(async (url, options = {}) => {
    const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    if (url.endsWith('/auth/me')) return loggedIn ? json(200, { user: { _id: 'u1', email: 'sam@example.com' } }) : json(401, { message: 'Please log in' });
    if (url.endsWith('/auth/login')) {
      return loginOk ? json(200, { user: { _id: 'u1', email: 'sam@example.com' } }) : json(401, { message: 'Incorrect email or password' });
    }
    if (url.includes('/api/jobs') && (options.method || 'GET') === 'GET') return json(200, jobs);
    return json(500, { message: 'unexpected request' });
  });
}

describe('App', () => {
  beforeEach(() => vi.unstubAllGlobals());

  it('shows the login screen when there is no session', async () => {
    vi.stubGlobal('fetch', mockApi({ loggedIn: false }));
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Log in to AppTrack' })).toBeInTheDocument();
  });

  it('shows the server error for a wrong password', async () => {
    vi.stubGlobal('fetch', mockApi({ loggedIn: false, loginOk: false }));
    render(<App />);
    await userEvent.type(await screen.findByLabelText('Email'), 'sam@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password');
  });

  it('validates the register form before sending it', async () => {
    const fetch = mockApi({ loggedIn: false });
    vi.stubGlobal('fetch', fetch);
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }));
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('Enter a valid email')).toBeInTheDocument();
    expect(screen.getByText('At least 8 characters')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1); // only the initial /auth/me
  });

  it("shows the board with the user's jobs when logged in", async () => {
    const jobs = [{ _id: 'j1', company: 'Acme', role: 'Frontend Dev', status: 'Interview', tags: ['react'] }];
    vi.stubGlobal('fetch', mockApi({ loggedIn: true, jobs }));
    render(<App />);
    expect(await screen.findByText('Frontend Dev')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Interview column' })).toHaveTextContent('Acme');
    expect(screen.getByText('sam@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
  });

  it('asks for confirmation in a dialog before deleting', async () => {
    const jobs = [{ _id: 'j1', company: 'Acme', role: 'Frontend Dev', status: 'Applied', tags: [] }];
    vi.stubGlobal('fetch', mockApi({ loggedIn: true, jobs }));
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Frontend Dev at Acme');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByText('Frontend Dev')).toBeInTheDocument();
  });
});

describe('Log out', () => {
  it('returns to the login screen', async () => {
    const fetch = vi.fn(async (url) => {
      const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
      if (url.endsWith('/auth/me')) return json(200, { user: { _id: 'u1', email: 'sam@example.com' } });
      if (url.endsWith('/auth/logout')) return new Response(null, { status: 204 });
      return json(200, []);
    });
    vi.stubGlobal('fetch', fetch);
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));
    expect(await screen.findByRole('heading', { name: 'Log in to AppTrack' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/auth/logout'), expect.objectContaining({ method: 'POST' }));
  });
});
