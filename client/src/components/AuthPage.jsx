import { useState } from 'react';
import * as api from '../api.js';
import Field from './Field.jsx';

const MIN_PASSWORD = 8;

function validate({ email, password }) {
  const errors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email';
  if (password.length < MIN_PASSWORD) errors.password = `At least ${MIN_PASSWORD} characters`;
  return errors;
}

export default function AuthPage({ onAuth }) {
  const [mode, setMode] = useState('login'); // or 'register'
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const found = isLogin ? {} : validate(form);
    setErrors(found);
    setMessage('');
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      onAuth(await (isLogin ? api.login(form) : api.register(form)));
    } catch (err) {
      setErrors(err.fields || {});
      setMessage(err.message);
      setBusy(false);
    }
  }

  function switchMode() {
    setMode(isLogin ? 'register' : 'login');
    setErrors({});
    setMessage('');
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="logo" aria-hidden="true">AT</div>
        <h1>{isLogin ? 'Log in to AppTrack' : 'Create your account'}</h1>
        {message && <p className="alert" role="alert">{message}</p>}
        <Field label="Email" type="email" name="email" autoComplete="email" value={form.email} onChange={update} error={errors.email} autoFocus />
        <Field
          label="Password"
          type="password"
          name="password"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          value={form.password}
          onChange={update}
          error={errors.password}
        />
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
        </button>
        <p className="muted">
          {isLogin ? 'New here?' : 'Already have an account?'}{' '}
          <button type="button" className="link-button" onClick={switchMode}>
            {isLogin ? 'Create an account' : 'Log in'}
          </button>
        </p>
      </form>
    </div>
  );
}
