import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { DEFAULT_AGE_MODE, type AgeMode, type RegisterResponse } from '../../../shared/types';
import { Icon } from '../../icons/Icon';
import { emojiFor } from '../../icons/iconMap';
import { AgeModeSelect } from '../../modules/families/components/AgeModeSelect';
import { AvatarPicker } from '../../modules/families/components/AvatarPicker';

type NewChild = { name: string; avatar: string; ageMode: AgeMode; phone: string; pin: string };

function newChild(avatar: string): NewChild {
  return { name: '', avatar, ageMode: DEFAULT_AGE_MODE, phone: '', pin: '' };
}

export function RegisterPage() {
  const [familyName, setFamilyName] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPassword, setParentPassword] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentPin, setParentPin] = useState('');
  const [children, setChildren] = useState<NewChild[]>([newChild(emojiFor('avatar.fox'))]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState<RegisterResponse | null>(null);

  const updateChild = (index: number, patch: Partial<NewChild>) =>
    setChildren((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item))
    );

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
        parentAvatar: emojiFor('avatar.parent-1'),
        parentPin: parentPin.trim() || undefined,
        children: children.map((child) => ({
          name: child.name.trim(),
          phone: child.phone.trim(),
          avatar: child.avatar,
          ageMode: child.ageMode,
          pin: child.pin || undefined,
        })),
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
            <span className="brand-logo"><Icon name="brand.logo" size={26} /></span>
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
          <span className="brand-logo"><Icon name="brand.logo" size={26} /></span>
          <span><strong>QuestBoard</strong><small>Family task adventures</small></span>
        </Link>
        <div className="auth-heading">
          <span className="auth-kicker">GET STARTED</span>
          <h1>Set up your family</h1>
          <p>Create your parent account, family board, and child profiles.</p>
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
            <label>Children</label>
            <div className="children-fields">
              {children.map((child, index) => (
                <div className="new-child-block" key={index}>
                <div className="child-edit-row">
                  <input
                    aria-label={`Child ${index + 1} name`}
                    value={child.name}
                    onChange={(event) => updateChild(index, { name: event.target.value })}
                    placeholder={`Child ${index + 1} name`}
                    required
                  />
                  <AgeModeSelect
                    value={child.ageMode}
                    onChange={(ageMode) => updateChild(index, { ageMode })}
                  />
                  {children.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() =>
                        setChildren((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index)
                        )
                      }
                    >
                      Remove
                    </button>
                  )}
                  <AvatarPicker
                    label={`Child ${index + 1} avatar`}
                    value={child.avatar}
                    onChange={(avatar) => updateChild(index, { avatar })}
                  />
                </div>
                <div className="form-row">
                  <div className="field">
                    <label htmlFor={`child-phone-${index}`}>Phone (E.164)</label>
                    <input
                      id={`child-phone-${index}`}
                      type="tel"
                      placeholder="+14155552671"
                      value={child.phone}
                      onChange={(event) => updateChild(index, { phone: event.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`child-pin-${index}`}>
                      6-digit PIN <span>(optional; set on first login)</span>
                    </label>
                    <input
                      id={`child-pin-${index}`}
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      pattern="\d{6}"
                      maxLength={6}
                      value={child.pin}
                      onChange={(event) =>
                        updateChild(index, { pin: event.target.value.replace(/\D/g, '') })
                      }
                    />
                  </div>
                </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={children.length >= 6}
              onClick={() =>
                setChildren((current) => [
                  ...current,
                  newChild(emojiFor('avatar.unicorn')),
                ])
              }
            >
              Add child {children.length}/6
            </button>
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
