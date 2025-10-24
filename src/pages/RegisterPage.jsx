import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { register as registerThunk } from "../store/auth";
import { navigate } from "../router";
import "../styles/global.css";
import "../styles/register.css";

export default function RegisterPage() {
  const dispatch = useDispatch();

  const [form, setForm] = useState({
    login: "",
    full_name: "",          
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);

  const mismatch =
    form.password.length > 0 &&
    form.confirm.length > 0 &&
    form.password !== form.confirm;

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (mismatch) {
      setError("Passwords do not match");
      return;
    }

    const res = await dispatch(
      registerThunk({
        login: (form.login || "").trim(),
        full_name: (form.full_name || "").trim(),
        email: (form.email || "").trim(),
        password: form.password,
        confirm_password: form.confirm,
      })
    );

    if (res?.ok) {
      setShowSuccess(true);             
    } else {
      setError(res?.message || "Registration failed");
    }
  };

  return (
    <section className="duck-page">
      <div className="duck-ripples" aria-hidden="true" />

      <main className="duck-container duck-container--auth" aria-label="DuckDebug sign-up layout">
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
              <h2 className="duck-card__title">Create your account</h2>
              <p className="duck-card__lead">
                Join DuckDebug to ask questions and help others debug faster.
              </p>
            </header>

            <form
              id="register-form"
              className="duck-form duck-form--compact"
              noValidate
              aria-describedby="form-hint"
              onSubmit={onSubmit}
            >
              <label className="duck-field">
                <span className="duck-label">Login</span>
                <input
                  className="duck-input"
                  id="login"
                  name="login"
                  placeholder="Login"
                  autoComplete="username"
                  required
                  value={form.login}
                  onChange={onChange}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Full name</span>
                <input
                  className="duck-input"
                  id="full_name"
                  name="full_name"
                  type="text"              
                  placeholder="Full name"
                  autoComplete="name"
                  required
                  value={form.full_name}
                  onChange={onChange}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Email</span>
                <input
                  className="duck-input"
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={onChange}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Password</span>
                <input
                  className="duck-input"
                  id="password"
                  name="password"
                  type="password"
                  placeholder="Create a password"
                  autoComplete="new-password"
                  required
                  value={form.password}
                  onChange={onChange}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Confirm password</span>
                <input
                  className="duck-input"
                  id="confirm"
                  name="confirm"
                  type="password"
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                  value={form.confirm}
                  onChange={onChange}
                  aria-invalid={mismatch ? "true" : "false"}
                />
              </label>

              {mismatch && (
                <div className="duck-error" aria-live="polite">
                  Passwords do not match.
                </div>
              )}

              <div className="duck-form__cta">
                <button
                  id="submit-btn"
                  className="duck-btn duck-btn--cta duck-btn--wide"
                  type="submit"
                  disabled={
                    mismatch ||
                    !form.login.trim() ||
                    !form.full_name.trim() ||
                    !form.email.trim() ||
                    !form.password
                  }
                >
                  Create account
                </button>
              </div>

              <div id="form-hint" className="duck-hint">
                Use a strong password. You can enable 2FA later in settings.
              </div>

              {!!error && (
                <div id="form-error" className="duck-error" aria-live="polite">
                  {error}
                </div>
              )}
            </form>

            <footer className="duck-card__foot">
              <p className="duck-note">
                Already have an account?{" "}
                <a
                  className="duck-link"
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate("/login");      
                  }}
                >
                  Sign in
                </a>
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
      {showSuccess && (
        <div
          id="success-modal"
          className="duck-modal duck-modal--open"
          role="dialog"
          aria-modal="true"
          aria-labelledby="success-title"
        >
          <div
            className="duck-modal__dialog duck-card duck-card--modal"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="success-title" className="duck-card__title">
              Registration successful
            </h3>
            <p className="duck-card__lead">
              We’ve sent a confirmation link to your email. After confirming, sign in.
            </p>
            <div className="duck-form__actions">
              <button className="duck-btn" onClick={() => setShowSuccess(false)}>
                Close
              </button>
              <button
                className="duck-btn duck-btn--cta"
                onClick={() => navigate("/login")}
              >
                Go to login
              </button>
            </div>
          </div>
          <div
            className="duck-modal__backdrop"
            aria-hidden="true"
            onClick={() => setShowSuccess(false)}
          />
        </div>
      )}
    </section>
  );
}
