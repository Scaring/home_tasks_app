import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import type { RegisterResponse } from '../../../shared/types';

const CHILD_AVATARS = ['🦊', '🐼', '🐶', '🦄', '🦖', '🚀'];

export function RegisterPage() {
  const [familyName, setFamilyName] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPassword, setParentPassword] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentPin, setParentPin] = useState('');
  const [childName, setChildName] = useState('');
  const [childPhone, setChildPhone] = useState('');
  const [childAvatar, setChildAvatar] = useState('🦊');
  const [childPin, setChildPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState<RegisterResponse | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.register({
        familyName: familyName.trim(),
        parentName: parentName.trim(),
        parentEmail: parentEmail.trim(),
        parentPassword,
        parentPhone: parentPhone.trim(),
        parentAvatar: '🦸‍♀️',
        parentPin: parentPin.trim() || undefined,
        childName: childName.trim(),
        childPhone: childPhone.trim(),
        childAvatar,
        childPin: childPin.trim() || undefined,
      });
      setRegistered(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your family.');
    } finally {
      setSubmitting(false);
    }
  };

  if (registered) {
    return (
      <main className="auth-shell">
        <section className="auth-panel">
          <Link className="auth-brand" to="/login" aria-label="QuestBoard home">
            <span className="brand-logo">🏆</span>
            <span>
              <strong>QuestBoard</strong>
              <small>Family task adventures</small>
            </span>
          </Link>
          <div className="auth-heading">
            <span className="auth-kicker">CHECK YOUR EMAIL</span>
            <h1>Verify your email address</h1>
            <p>{registered.message}</p>
          </div>

          {registered.verificationToken && (
            <div style={{ margin: '1rem 0' }}>
              <Link
                className="btn btn-primary auth-submit"
                to={`/verify-email?token=${encodeURIComponent(registered.verificationToken)}`}
              >
                Verify email now (dev)
              </Link>
            </div>
          )}

          <p className="auth-switch">
            Already verified? <Link to="/login">Sign in</Link>
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="auth-brand" to="/login" aria-label="QuestBoard home">
          <span className="brand-logo">🏆</span>
          <span>
            <strong>QuestBoard</strong>
            <small>Family task adventures</small>
          </span>
        </Link>
        <div className="auth-heading">
          <span className="auth-kicker">GET STARTED</span>
          <h1>Set up your family</h1>
          <p>Create your parent account, family board, and first child profile.</p>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <form className="form-grid auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="family-name">Family name</label>
            <input
              id="family-name"
              value={familyName}
              onChange={(event) => setFamilyName(event.target.value)}
              autoComplete="organization"
              required
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="parent-name">Your name (Parent)</label>
              <input
                id="parent-name"
                value={parentName}
                onChange={(event) => setParentName(event.target.value)}
                autoComplete="name"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="parent-email">Email</label>
              <input
                id="parent-email"
                type="email"
                value={parentEmail}
                onChange={(event) => setParentEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="parent-password">Password (min 8 chars)</label>
              <input
                id="parent-password"
                type="password"
                minLength={8}
                value={parentPassword}
                onChange={(event) => setParentPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="parent-phone">Parent phone (E.164)</label>
              <input
                id="parent-phone"
                type="tel"
                placeholder="+14155552670"
                value={parentPhone}
                onChange={(event) => setParentPhone(event.target.value)}
                autoComplete="tel"
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="parent-pin">
              Parent PIN <span>(optional, for approvals)</span>
            </label>
            <input
              id="parent-pin"
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              value={parentPin}
              onChange={(event) => setParentPin(event.target.value)}
              maxLength={8}
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="child-name">Child name</label>
              <input
                id="child-name"
                value={childName}
                onChange={(event) => setChildName(event.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="child-phone">Child phone (E.164)</label>
              <input
                id="child-phone"
                type="tel"
                placeholder="+14155552671"
                value={childPhone}
                onChange={(event) => setChildPhone(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="child-avatar">Child avatar</label>
              <select
                id="child-avatar"
                value={childAvatar}
                onChange={(event) => setChildAvatar(event.target.value)}
              >
                {CHILD_AVATARS.map((avatar) => (
                  <option key={avatar} value={avatar}>
                    {avatar}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="child-pin">
                Child 6-digit PIN <span>(optional; child can set on first login)</span>
              </label>
              <input
                id="child-pin"
                type="password"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                placeholder="6 digits"
                value={childPin}
                onChange={(event) =>
                  setChildPin(event.target.value.replace(/\D/g, '').slice(0, 6))
                }
              />
            </div>
          </div>

          <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Creating family…' : 'Create family'}
          </button>
        </form>

        <p className="auth-switch">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
