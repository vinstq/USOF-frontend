import React from "react";
import { useRoute, navigate } from "../router";
import api from "../api/axios";
import "../styles/global.css";
import "../styles/reset.css";

export default function ResetPasswordPage() {
  const { query } = useRoute([]);
  const token = query?.token || "";

  const [password, setPassword] = React.useState("");
  const [err, setErr] = React.useState("");
  const [done, setDone] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [show, setShow] = React.useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!token) { setErr("Reset token is missing"); return; }
    if (password.trim().length < 8) { setErr("Password must be at least 8 characters"); return; }

    try {
      setLoading(true);
      await api.post(`/auth/password-reset/${encodeURIComponent(token)}`, { password: password.trim() });
      setDone(true);
    } catch (e2) {
      setErr(e2?.response?.data?.message || e2.message || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="duck-page">
      <div className="duck-ripples" aria-hidden="true" />

      <main className="duck-container duck-container--auth" aria-label="Password reset layout">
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
            {!done ? (
              <>
                <header className="duck-card__head">
                  <h2 className="duck-card__title">Set a new password</h2>
                  <p className="duck-card__lead">Enter your new password and press save.</p>
                </header>

                {!token && (
                  <div className="duck-error" role="alert">
                    Reset token not found. Open this page from the link in your email.
                  </div>
                )}

                <form className="duck-form reset-form" onSubmit={onSubmit} noValidate>
                  <label className="duck-field">
                    <span className="duck-label">New password</span>
                    <div className="duck-input-wrap">
                      <input
                        className="duck-input"
                        type={show ? "text" : "password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={8}
                        required
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        className="duck-iconbtn reset-toggle"
                        aria-label={show ? "Hide password" : "Show password"}
                        onClick={() => setShow((v) => !v)}
                        title={show ? "Hide password" : "Show password"}
                      >
                        {show ? "🙈" : "👁️"}
                      </button>
                    </div>
                    <small className="reset-hint">Minimum 8 characters.</small>
                  </label>

                  {err && <div className="duck-error" role="alert">{err}</div>}

                  <div className="duck-form__actions reset-actions">
                    <button
                      type="submit"
                      className="duck-btn duck-btn--cta duck-btn--wide"
                      disabled={loading || !token}
                    >
                      {loading ? "Saving…" : "Save"}
                    </button>
                    <button
                      type="button"
                      className="duck-btn duck-btn--ghost duck-btn--wide"
                      onClick={() => navigate("/")}
                    >
                      Go to home
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <header className="duck-card__head">
                  <h2 className="duck-card__title">Password has been reset</h2>
                  <p className="duck-card__lead">You can now sign in with your new password.</p>
                </header>

                <div className="duck-success reset-success" role="status">
                  Password updated successfully
                </div>

                <div className="duck-form reset-actions">
                  <button
                    type="button"
                    className="duck-btn duck-btn--cta duck-btn--wide"
                    onClick={() => navigate("/login")}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    className="duck-btn duck-btn--ghost duck-btn--wide"
                    onClick={() => navigate("/")}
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
