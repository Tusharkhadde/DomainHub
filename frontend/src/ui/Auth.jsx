import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { PasswordInput } from '@/components/ui/password-input.jsx';
import { ArrowRight, ShieldCheck } from 'lucide-react';

export function Login({ onLogin, mode = 'login' }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const signup = mode === 'register';
  const location = useLocation();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form);
    if (!payload.password && password) {
      payload.password = password;
    }

    try {
      let user = await api.post(`/auth/${signup ? 'register' : 'login'}`, payload);
      if (signup) {
        await api.post('/auth/login', { email: payload.email, password: payload.password });
      }
      try {
        user = await api.get('/auth/me');
      } catch {
        throw new Error(
          'Sign-in succeeded, but the browser did not keep the session. Confirm the API proxy is configured, then try again.'
        );
      }
      onLogin(user);
      const from = location.state?.from;
      const target = location.state?.domain
        ? '/search'
        : from && from.startsWith('/') && from !== '/login' && from !== '/register'
          ? from
          : '/';
      navigate(target, {
        replace: true,
        state: location.state?.domain ? { domain: location.state.domain } : undefined,
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-aside">
        <Link className="auth-home" to="/">
          <span className="site-brand-icon">
            D<span />
          </span>
          <span>domain hub</span>
        </Link>
        <div className="auth-aside-copy">
          <span className="section-index">ENTERPRISE DOMAIN MANAGEMENT</span>
          <h1>
            Control your names,
            <br />
            DNS, and auctions.
          </h1>
          <p>
            Secure DNS record routing, transactional domain transfers, and timed bidding protected by input guardrails.
          </p>
        </div>
        <span className="auth-aside-foot flex items-center gap-2">
          <ShieldCheck className="size-3.5 inline text-emerald-400" /> Protected with Bollard UI input safety guards.
        </span>
      </div>

      <section className="auth-main">
        <Link className="auth-back" to="/">
          ← Back to home
        </Link>
        <form className="auth-form" onSubmit={submit}>
          <span className="section-index">{signup ? 'GET STARTED' : 'WELCOME BACK'}</span>
          <h2>{signup ? 'Create your account' : 'Sign in'}</h2>
          <p>
            {signup
              ? 'Start organizing your domain portfolio with real-time bidding and DNS.'
              : 'Continue to your Domain Hub workspace.'}
          </p>

          {signup && (
            <label>
              Your name
              <input name="name" required autoComplete="name" placeholder="Full name" />
            </label>
          )}

          <label>
            Email address
            <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
          </label>

          <div className="mt-4">
            <PasswordInput
              id="password"
              name="password"
              label="Password"
              required
              autoComplete={signup ? 'new-password' : 'current-password'}
              placeholder="Enter password (e.g. 1234)"
              peek="toggle"
              value={password}
              onValueChange={setPassword}
              hint="Numbers or simple passwords supported (e.g. 1234)."
            />
          </div>

          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}

          <button className="button button-blue auth-submit mt-6" disabled={busy}>
            <span>{busy ? (signup ? 'Creating account…' : 'Signing in…') : signup ? 'Create account' : 'Sign in'}</span>
            <ArrowRight className="size-4" />
          </button>

          <div className="auth-switch">
            {signup ? 'Already have an account?' : 'New to Domain Hub?'}{' '}
            <Link to={signup ? '/login' : '/register'} state={location.state}>
              {signup ? 'Sign in' : 'Create an account'}
            </Link>
          </div>
        </form>
        <p className="auth-disclaimer">
          Domain Hub demo workspace · Local and Neon PostgreSQL enabled · Direct SQL transactions.
        </p>
      </section>
    </main>
  );
}
