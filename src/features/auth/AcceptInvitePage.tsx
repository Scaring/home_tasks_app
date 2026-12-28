import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api';
import { Icon } from '../../icons/Icon';

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [code, setCode] = useState(searchParams.get('code') ?? '');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.acceptInvite({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        password,
      });
      navigate(`/${res.family._id}/parent-board/${res.member._id}`, {
        state: { parentAuthenticated: true },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept invite.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="auth-brand" to="/login" aria-label="QuestBoard home">
          <span className="brand-logo"><Icon name="brand.logo" size={26} /></span>
          <span>
            <strong>QuestBoard</strong>
            <small>Family task adventures</small>
          </span>
        </Link>
        <div className="auth-heading">
          <span className="auth-kicker">JOIN FAMILY</span>
          <h1>Accept parent invite</h1>
          <p>Enter your 8-character invite code and set your password.</p>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <form className="form-grid auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="invite-code">Invite code</label>
            <input
              id="invite-code"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              maxLength={8}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="invite-name">Your name</label>
            <input
              id="invite-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="invite-email">Email</label>
            <input
              id="invite-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="invite-phone">Phone number (E.164)</label>
            <input
              id="invite-phone"
              type="tel"
              placeholder="+14155552672"
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="invite-password">Set your password (min 8 chars)</label>
            <input
              id="invite-password"
              type="password"
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              required
            />
          </div>
          <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Joining family…' : 'Join family'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
