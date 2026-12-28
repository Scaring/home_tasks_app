import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { Icon } from '../../icons/Icon';

type LoginMode = 'parent' | 'child';

export function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<LoginMode>('parent');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'parent') {
        const res = await api.loginParent(email.trim(), password);
        navigate(`/${res.family._id}/parent-board/${res.member._id}`, {
          state: { parentAuthenticated: true },
        });
      } else {
        const res = await api.loginChild(phoneNumber.trim(), pin.trim());
        navigate(`/${res.family._id}/child-board/${res.member._id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="auth-brand" to="/login" aria-label="QuestBoard home">
          <span className="brand-logo"><Icon name="brand.logo" size={26} /></span>
          <span><strong>QuestBoard</strong><small>Family task adventures</small></span>
        </Link>
        <div className="auth-heading">
          <span className="auth-kicker">WELCOME BACK</span>
          <h1>Sign in to your board</h1>
          <p>Parents sign in with email and password; children sign in with phone and 6-digit PIN.</p>
        </div>

        <div className="role-switcher" style={{ marginBottom: '1rem' }} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'parent'}
            className={`role-btn ${mode === 'parent' ? 'active' : ''}`}
            onClick={() => {
              setMode('parent');
              setError('');
            }}
          >
            <Icon name="avatar.parent-1" /> Parent
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'child'}
            className={`role-btn ${mode === 'child' ? 'active' : ''}`}
            onClick={() => {
              setMode('child');
              setError('');
            }}
          >
            <Icon name="avatar.fox" /> Child
          </button>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <form className="form-grid auth-form" onSubmit={handleSubmit}>
          {mode === 'parent' ? (
            <>
              <div className="field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
            </>
          ) : (
            <>
              <div className="field">
                <label htmlFor="child-phone">Phone number (E.164)</label>
                <input
                  id="child-phone"
                  type="tel"
                  placeholder="+14155552671"
                  autoComplete="tel"
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="child-pin">6-digit PIN</label>
                <input
                  id="child-pin"
                  type="password"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  minLength={6}
                  placeholder="••••••"
                  autoComplete="current-password"
                  value={pin}
                  onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
                <small style={{ opacity: 0.75 }}>
                  First time signing in? Enter the 6-digit PIN you want to set.
                </small>
              </div>
            </>
          )}

          <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          New to QuestBoard? <Link to="/register">Register your family</Link>
        </p>
        <p className="auth-switch">
          Have a second-parent invite code? <Link to="/accept-invite">Join your family</Link>
        </p>
      </section>
    </main>
  );
}
