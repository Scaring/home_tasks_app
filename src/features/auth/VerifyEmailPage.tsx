import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api';
import { Icon } from '../../icons/Icon';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'verifying' | 'error'>('verifying');
  const [error, setError] = useState('');

  useEffect(() => {
    const token = searchParams.get('token') ?? '';
    if (!token) {
      setStatus('error');
      setError('Missing verification token.');
      return;
    }

    api
      .verifyEmail(token)
      .then((res) => {
        navigate(`/${res.family._id}/parent-board/${res.member._id}`, {
          replace: true,
          state: { parentAuthenticated: true },
        });
      })
      .catch((err: unknown) => {
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Email verification failed.');
      });
  }, [navigate, searchParams]);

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
          <span className="auth-kicker">EMAIL VERIFICATION</span>
          <h1>{status === 'verifying' ? 'Verifying your email…' : 'Verification failed'}</h1>
        </div>
        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}
        {status === 'error' && (
          <p className="auth-switch">
            <Link to="/login">Return to sign in</Link>
          </p>
        )}
      </section>
    </main>
  );
}
