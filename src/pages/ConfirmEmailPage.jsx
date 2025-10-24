import React from 'react';
import { useDispatch } from 'react-redux';
import { navigate } from '../router';
import api from '../api/axios';
import { me } from '../store/auth';
import '../styles/global.css';
import '../styles/confirm.css';

function useEmailToken() {
  const [token, setToken] = React.useState('');

  React.useEffect(() => {
    const hash = window.location.hash || '';

    const qIdx = hash.indexOf('?');
    if (qIdx !== -1) {
      const params = new URLSearchParams(hash.slice(qIdx + 1));
      const t = params.get('token');
      if (t) { setToken(t); return; }
    }

    const m = hash.match(/\/confirm-email\/token=([^&]+)/i);
    if (m?.[1]) { setToken(decodeURIComponent(m[1])); return; }

    setToken('');
  }, []);

  return token;
}

export default function ConfirmEmailPage() {
  const dispatch = useDispatch();
  const token = useEmailToken();

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);

  const onConfirm = async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      try {
        await api.post(`/auth/confirm-email/${encodeURIComponent(token)}`);
      } catch {
        await api.get(`/auth/confirm-email/${encodeURIComponent(token)}`);
      }
      setConfirmed(true);
      try { await dispatch(me()); } catch {}
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Failed to confirm email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="duck-page">
      <div className="duck-ripples" aria-hidden="true" />

      <main
        className="duck-container duck-container--auth"
        aria-label="Email confirmation layout"
      >
        <aside className="banner" aria-label="DuckDebug brand banner">
          <div className="banner__inner">
            <h1 className="banner__title">DuckDebug</h1>
            <p className="banner__subtitle">
              Forum of sharp questions &amp;<br /> helpful quacks
            </p>

            <div className="banner__mascot">
              <img
                className="banner__img"
                src="/assets/icons/duck_debug_icon.png"
                alt="DuckDebug mascot"
                width="220"
                height="220"
                loading="lazy"
              />
            </div>
          </div>
        </aside>

        <div className="duck-auth-wrap">
          <div className="duck-card duck-card--narrow">
            <header className="duck-card__head">
              <h2 className="duck-card__title">Email confirmation</h2>
              <p className="duck-card__lead">
                Please confirm your email to finish setting up your account.
              </p>
            </header>

            {!token ? (
              <div className="duck-error" role="alert">
                Token not found. Open this page from the link in your email.
              </div>
            ) : !confirmed ? (
              <>

                {error && (
                  <div className="duck-error" role="alert">
                    {error}
                  </div>
                )}

                <div className="duck-form confirm-actions">
                  <button
                    className="duck-btn duck-btn--cta duck-btn--wide"
                    onClick={onConfirm}
                    disabled={loading}
                  >
                    {loading ? 'Confirming…' : 'Confirm'}
                  </button>

                  <button
                    type="button"
                    className="duck-btn duck-btn--ghost duck-btn--wide"
                    onClick={() => navigate('/')}
                  >
                    Go to home
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="duck-success confirm-success" role="status">
                  Email successfully confirmed
                </div>

                <div className="duck-form confirm-actions">
                  <button
                    type="button"
                    className="duck-btn duck-btn--cta duck-btn--wide"
                    onClick={() => navigate('/login')}
                  >
                    Sign in
                  </button>

                  <button
                    type="button"
                    className="duck-btn duck-btn--ghost duck-btn--wide"
                    onClick={() => navigate('/')}
                  >
                    Go to home
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      <div className="duck-lilypad duck-lilypad--bl" aria-hidden="true" />
      <div className="duck-lilypad duck-lilypad--tr" aria-hidden="true" />
    </section>
  );
}
