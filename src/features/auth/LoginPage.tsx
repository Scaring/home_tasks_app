import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, type FamilySummary } from '../../api';
import { Icon } from '../../icons/Icon';

export function LoginPage() {
  const navigate = useNavigate();
  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [familyId, setFamilyId] = useState('');
  const [memberId, setMemberId] = useState('child');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.getFamilies()
      .then((list) => {
        setFamilies(list);
        setFamilyId(list[0]?._id ?? '');
        setMemberId(list[0]?.children[0]?._id ?? '');
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Could not load families.'))
      .finally(() => setLoading(false));
  }, []);

  const family = families.find((item) => item._id === familyId);
  const selectedParent = useMemo(
    () => family?.parents.find((parent) => parent._id === memberId),
    [family, memberId]
  );
  const selectedChild = family?.children.find((child) => child._id === memberId);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!family) return;

    setSubmitting(true);
    try {
      if (selectedParent && family.hasParentPin) {
        const result = await api.verifyPin(family._id, pin);
        if (!result.valid) {
          setError('That parent PIN is not correct.');
          return;
        }
      }
      navigate(
        selectedParent
          ? `/${family._id}/parent-board/${selectedParent._id}`
          : `/${family._id}/child-board/${selectedChild?._id ?? family.children[0]._id}`,
        { state: { parentAuthenticated: Boolean(selectedParent && family.hasParentPin) } }
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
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
          <h1>Choose your board</h1>
          <p>Pick your family and who is signing in.</p>
        </div>

        {error && <div className="error-banner" role="alert">{error}</div>}
        {!loading && families.length === 0 ? (
          <div className="auth-empty">
            <p>No family has been set up yet.</p>
            <Link className="btn btn-primary" to="/register">Create a family</Link>
          </div>
        ) : (
          <form className="form-grid auth-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="family">Family</label>
              <select id="family" value={familyId} onChange={(event) => {
                setFamilyId(event.target.value);
                setMemberId(
                  families.find((item) => item._id === event.target.value)?.children[0]?._id ?? ''
                );
                setPin('');
              }} required disabled={loading}>
                {families.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="member">Board</label>
              <select id="member" value={memberId} onChange={(event) => setMemberId(event.target.value)}>
                {family?.children.map((child) => (
                  <option key={child._id} value={child._id}>
                    {child.name} (child)
                  </option>
                ))}
                {family?.parents.map((parent) => (
                  <option key={parent._id} value={parent._id}>{parent.name} (parent)</option>
                ))}
              </select>
            </div>
            {selectedParent && family?.hasParentPin && (
              <div className="field">
                <label htmlFor="pin">Parent PIN</label>
                <input id="pin" type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={(event) => setPin(event.target.value)} required />
              </div>
            )}
            <button className="btn btn-primary auth-submit" type="submit" disabled={loading || submitting || !family}>
              {submitting ? 'Signing in…' : 'Continue'}
            </button>
          </form>
        )}

        <p className="auth-switch">New to QuestBoard? <Link to="/register">Register your family</Link></p>
      </section>
    </main>
  );
}