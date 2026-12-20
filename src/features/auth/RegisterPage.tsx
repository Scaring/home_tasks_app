import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';

export function RegisterPage() {
  const navigate = useNavigate();
  const [familyName, setFamilyName] = useState('');
  const [parentName, setParentName] = useState('');
  const [secondParentName, setSecondParentName] = useState('');
  const [children, setChildren] = useState([{ name: '', avatar: '🦊' }]);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const parents = [{ name: parentName.trim(), avatar: '🦸‍♀️' }];
      if (secondParentName.trim()) parents.push({ name: secondParentName.trim(), avatar: '🦸‍♂️' });
      const family = await api.createFamily({
        name: familyName.trim(),
        parents,
        children: children.map((child) => ({
          name: child.name.trim(),
          avatar: child.avatar,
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
          <span className="brand-logo">🏆</span>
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
                    onChange={(event) =>
                      setChildren((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, name: event.target.value }
                            : item
                        )
                      )
                    }
                    placeholder={`Child ${index + 1} name`}
                    required
                  />
                  <select
                    aria-label={`Child ${index + 1} avatar`}
                    value={child.avatar}
                    onChange={(event) =>
                      setChildren((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, avatar: event.target.value }
                            : item
                        )
                      )
                    }
                  >
                    {['🦊', '🦄', '🐼', '🦁', '🚀', '🦖'].map((avatar) => (
                      <option key={avatar} value={avatar}>{avatar}</option>
                    ))}
                  </select>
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
                  { name: '', avatar: '🦄' },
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