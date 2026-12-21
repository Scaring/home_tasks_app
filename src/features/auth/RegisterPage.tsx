import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { DEFAULT_AGE_MODE, type AgeMode } from '../../../shared/types';
import { Icon } from '../../icons/Icon';
import { emojiFor } from '../../icons/iconMap';
import { AgeModeSelect } from '../../modules/families/components/AgeModeSelect';
import { AvatarPicker } from '../../modules/families/components/AvatarPicker';

type NewChild = { name: string; avatar: string; ageMode: AgeMode };

function newChild(avatar: string): NewChild {
  return { name: '', avatar, ageMode: DEFAULT_AGE_MODE };
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [familyName, setFamilyName] = useState('');
  const [parentName, setParentName] = useState('');
  const [secondParentName, setSecondParentName] = useState('');
  const [children, setChildren] = useState<NewChild[]>([newChild(emojiFor('avatar.fox'))]);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateChild = (index: number, patch: Partial<NewChild>) =>
    setChildren((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item))
    );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const parents = [{ name: parentName.trim(), avatar: emojiFor('avatar.parent-1') }];
      if (secondParentName.trim()) {
        parents.push({ name: secondParentName.trim(), avatar: emojiFor('avatar.parent-2') });
      }
      const family = await api.createFamily({
        name: familyName.trim(),
        parents,
        children: children.map((child) => ({
          name: child.name.trim(),
          avatar: child.avatar,
          ageMode: child.ageMode,
        })),
        parentPin: pin.trim() || undefined,
      });
      navigate(`/${family._id}/parent-board/${family.parents[0]._id}`, {
        state: { parentAuthenticated: true },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your family.');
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
          <span className="auth-kicker">GET STARTED</span>
          <h1>Set up your family</h1>
          <p>Create your shared task board in a few details.</p>
        </div>

        {error && <div className="error-banner" role="alert">{error}</div>}
        <form className="form-grid auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="family-name">Family name</label>
            <input id="family-name" value={familyName} onChange={(event) => setFamilyName(event.target.value)} autoComplete="organization" required />
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="parent-name">Parent name</label>
              <input id="parent-name" value={parentName} onChange={(event) => setParentName(event.target.value)} autoComplete="name" required />
            </div>
            <div className="field">
              <label htmlFor="second-parent">Second parent <span>(optional)</span></label>
              <input id="second-parent" value={secondParentName} onChange={(event) => setSecondParentName(event.target.value)} />
            </div>
          </div>
          <div className="field">
            <label>Children</label>
            <div className="children-fields">
              {children.map((child, index) => (
                <div className="child-edit-row" key={index}>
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
            <label htmlFor="parent-pin">Parent PIN <span>(optional)</span></label>
            <input id="parent-pin" type="password" inputMode="numeric" autoComplete="new-password" value={pin} onChange={(event) => setPin(event.target.value)} maxLength={8} />
          </div>
          <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Creating family…' : 'Create family'}
          </button>
        </form>
        <p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
      </section>
    </main>
  );
}