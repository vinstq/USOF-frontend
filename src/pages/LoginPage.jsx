import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { login, requestPasswordReset } from '../store/auth';
import { navigate, useRoute } from '../router';
import '../styles/global.css';
import '../styles/login.css';

export default function LoginPage() {
  const dispatch = useDispatch();
  const { loading, error, user } = useSelector((s) => s.auth);
  const route = useRoute([]);
  const [form, setForm] = React.useState({ login: '', password: '' });
  const [touched, setTouched] = React.useState({});

  const [showReset, setShowReset] = React.useState(false);
  const [resetEmail, setResetEmail] = React.useState('');
  const [resetTouched, setResetTouched] = React.useState(false);
  const [resetSending, setResetSending] = React.useState(false);
  const [resetDone, setResetDone] = React.useState(false);

  React.useEffect(() => {
    if (user) navigate(route.query.next || '/');
  }, [user, route.query.next]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const onBlur = (e) => setTouched({ ...touched, [e.target.name]: true });

  const invalid = !form.login || !form.password;
  const onSubmit = (e) => {
    e.preventDefault();
    if (invalid || loading) return;
    dispatch(login(form));
  };

  const openReset = () => {
    setShowReset(true);
    setResetEmail('');
    setResetTouched(false);
    setResetSending(false);
    setResetDone(false);
  };
  const closeReset = () => setShowReset(false);

  const emailInvalid = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail);

  const onResetSubmit = async (e) => {
    e.preventDefault();
    setResetTouched(true);
    if (emailInvalid || resetSending) return;

    setResetSending(true);
    try {
      await dispatch(requestPasswordReset(resetEmail));
      setResetDone(true);
    } finally {
      setResetSending(false);
    }
  };

  React.useEffect(() => {
    if (!showReset) return;
    const onKey = (e) => e.key === 'Escape' && closeReset();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showReset]);

  return (
    <section className="duck-page">
      <div className="duck-ripples" aria-hidden="true" />

      <main className="duck-container duck-container--auth" aria-label="DuckDebug sign-in layout">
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
                width="250"
                height="240"
                loading="lazy"
              />
            </div>
          </div>
        </aside>

        <section className="duck-auth-wrap">
          <div className="duck-card duck-card--narrow">
            <header className="duck-card__head">
              <h2 className="duck-card__title">Welcome back</h2>
              <p className="duck-card__lead">Sign in to continue debugging faster.</p>
            </header>

            <form
              id="login-form"
              className="duck-form duck-form--compact"
              noValidate
              aria-describedby="form-hint"
              onSubmit={onSubmit}
            >
              <label className="duck-field">
                <span className="duck-label">Login or email</span>
                <input
                  className="duck-input"
                  id="login"
                  name="login"
                  placeholder="Login or email"
                  autoComplete="username"
                  required
                  value={form.login}
                  onChange={onChange}
                  onBlur={onBlur}
                  aria-invalid={touched.login && !form.login}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Password</span>
                <input
                  className="duck-input"
                  id="password"
                  type="password"
                  name="password"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  value={form.password}
                  onChange={onChange}
                  onBlur={onBlur}
                  aria-invalid={touched.password && !form.password}
                />
              </label>

              <div className="duck-form__cta">
                <button
                  id="submit-btn"
                  className="duck-btn duck-btn--cta duck-btn--wide"
                  type="submit"
                  disabled={loading || invalid}
                >
                  {loading ? 'Signing in…' : 'Sign in'}
                </button>

                <button
                  id="open-reset"
                  type="button"
                  className="duck-link duck-link--sub duck-link--button"
                  onClick={openReset}
                >
                  Forgot your password?
                </button>
              </div>

              {error && <div id="form-error" className="duck-error">{error}</div>}
            </form>

            <footer className="duck-card__foot">
              <p className="duck-note">
                Don’t have an account? <a className="duck-link" href="/register">Create one</a>
              </p>

              <ul className="duck-badges" aria-hidden="true">
                <li className="duck-badge">No spam — only useful quacks</li>
                <li className="duck-badge">2FA-ready</li>
                <li className="duck-badge">GDPR-friendly</li>
              </ul>
            </footer>
          </div>
        </section>
      </main>

      <div className="duck-lilypad duck-lilypad--bl" aria-hidden="true" />
      <div className="duck-lilypad duck-lilypad--tr" aria-hidden="true" />

      {showReset && (
        <div
          className="duck-modal duck-modal--open"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-title"
          onClick={(e) => {
            if (e.target.hasAttribute('data-close')) closeReset();
          }}
        >
          <div className="duck-modal__backdrop" data-close="" />
          <div
            className="duck-modal__dialog"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="duck-card duck-card--modal">
              <h3 id="reset-title" className="duck-card__title">Reset password</h3>

              {resetDone ? (
                <div className="duck-success" style={{ marginBottom: 12 }}>
                  If the email exists, we’ve sent a reset link. Please check your inbox.
                </div>
              ) : (
                <form id="reset-form" className="duck-form duck-form--compact" noValidate onSubmit={onResetSubmit}>
                  <label className="duck-field">
                    <span className="duck-label">Email</span>
                    <input
                      className="duck-input"
                      id="reset-email"
                      type="email"
                      name="resetEmail"
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      onBlur={() => setResetTouched(true)}
                      aria-invalid={resetTouched && emailInvalid}
                    />
                  </label>

                  <div className="duck-form__actions">
                    <button type="button" className="duck-btn" data-close onClick={closeReset}>
                      Cancel
                    </button>
                    <button
                      id="reset-submit"
                      type="submit"
                      className="duck-btn duck-btn--cta"
                      disabled={resetSending || emailInvalid}
                    >
                      {resetSending ? 'Sending…' : 'Send reset link'}
                    </button>
                  </div>

                  {resetTouched && emailInvalid && (
                    <div className="duck-error" style={{ marginTop: 8 }}>
                      Please enter a valid email.
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
