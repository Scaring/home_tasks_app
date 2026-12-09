import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';

export function RegisterPage() {
  const navigate = useNavigate();
  const [familyName, setFamilyName] = useState('');
  const [parentName, setParentName] = useState('');
  const [secondParentName, setSecondParentName] = useState('');
  const [childName, setChildName] = useState('');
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
        child: { name: childName.trim(), avatar: '🦊' },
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
            <label htmlFor="child-name">Child name</label>
            <input id="child-name" value={childName} onChange={(event) => setChildName(event.target.value)} required />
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