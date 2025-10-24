import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { me, updateProfile, uploadAvatar } from "../store/auth";
import "../styles/global.css";
import "../styles/settings.css";

const toMsg = (e) =>
  typeof e === "string" ? e : e?.message || e?.error || e?.code || (e ? JSON.stringify(e) : "");

export default function SettingsPage() {
  const dispatch = useDispatch();
  const { user, loading, error } = useSelector((s) => s.auth);

  React.useEffect(() => { if (!user) dispatch(me()); }, [dispatch, user]);

  const [profile, setProfile] = React.useState({
    login: "",
    fullName: "",
    email: "",
    role: "user",
    accessCode: "",     
    newPassword: "",
    confirmPassword: "",
  });
  const [avatarPreview, setAvatarPreview] = React.useState(null);
  const [localErr, setLocalErr] = React.useState(null);
  const [okMsg, setOkMsg] = React.useState(null);

  React.useEffect(() => {
    if (!user) return;
    setProfile((p) => ({
      ...p,
      login: user.login ?? user.username ?? "",
      fullName:
        user.full_name ??
        user.fullName ??
        user.name ??
        [user.firstName ?? user.first_name, user.lastName ?? user.last_name].filter(Boolean).join(" "),
      email: user.email ?? "",
      role: user.role === "admin" ? "admin" : "user",
      accessCode: "",
    }));
  }, [user]);

  const onField = (e) => setProfile((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onAvatarFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setAvatarPreview(URL.createObjectURL(f));
    dispatch(uploadAvatar(f));
  };

  const submitProfile = async (e) => {
    e.preventDefault();
    setLocalErr(null);
    setOkMsg(null);

    if (profile.newPassword || profile.confirmPassword) {
      if (profile.newPassword.length < 6) return setLocalErr("Пароль має містити щонайменше 6 символів.");
      if (profile.newPassword !== profile.confirmPassword) return setLocalErr("Паролі не співпадають.");
    }

    const trim = (v) => (typeof v === "string" ? v.trim() : v);
    const isAdminNow = user?.role === "admin";
    const wantsAdmin = profile.role === "admin" && !isAdminNow;

    if (wantsAdmin && !trim(profile.accessCode)) {
      setLocalErr("Введи код доступу для підвищення до адміністратора.");
      return;
    }

    const body = {};
    const login = trim(profile.login);
    const fullName = trim(profile.fullName);
    const email = trim(profile.email);

    if (login) body.login = login;
    if (fullName) body.full_name = fullName;
    if (email) body.email = email;

    if (profile.role) body.role = profile.role;

    if (wantsAdmin) body.access_code = trim(profile.accessCode);

    if (profile.newPassword) body.password = profile.newPassword;

    try {
      const res = await dispatch(updateProfile(body));
      if (res?.ok) {
        setOkMsg("Профіль оновлено.");
        setProfile((p) => ({ ...p, newPassword: "", confirmPassword: "", accessCode: "" }));
      } else {
        setLocalErr(res?.message || "Помилка збереження профілю");
      }
    } catch (err) {
      setLocalErr(toMsg(err?.response?.data) || "Помилка збереження профілю");
    }
  };

  const avatarUrl = user?.avatarUrl || user?.avatar || user?.photo || user?.image || user?.avatarPath;

   return (
    <section className="duck-page">
      <div className="duck-ripples" aria-hidden="true" />

      <main className="duck-container" aria-label="Profile settings">
        <div className="duck-card duck-settings">
          <header className="duck-settings__head">
            <h1 className="duck-settings__title">Profile settings</h1>
          </header>

          <section className="duck-settings__avatarRow">
            <div className="duck-avatarCircle" aria-label="User avatar">
              {avatarPreview || avatarUrl ? (
                <img
                  className="duck-avatarCircle__img"
                  src={avatarPreview || avatarUrl}
                  alt="avatar"
                />
              ) : (
                <div className="duck-avatarCircle__fallback">U</div>
              )}
            </div>

            <div className="duck-file">
              <label className="duck-btn duck-btn--ghost duck-file__label">
                <input
                  type="file"
                  accept="image/*"
                  onChange={onAvatarFile}
                  className="duck-file__input"
                />
                Upload avatar
              </label>
              <p className="duck-note">PNG/JPG/WebP, up to ~5MB.</p>
            </div>
          </section>

          <form className="duck-form duck-settings__form" onSubmit={submitProfile} noValidate>
            <div className="duck-grid">
              <label className="duck-field">
                <span className="duck-label">Login</span>
                <input
                  className="duck-input"
                  name="login"
                  placeholder="Login"
                  value={profile.login}
                  onChange={onField}
                  required
                  autoComplete="username"
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Full name</span>
                <input
                  className="duck-input"
                  name="fullName"
                  placeholder="Full name"
                  value={profile.fullName}
                  onChange={onField}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Email</span>
                <input
                  className="duck-input"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={profile.email}
                  onChange={onField}
                  required
                  autoComplete="email"
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Role</span>
                <select
                  className="duck-input duck-select"
                  name="role"
                  value={profile.role}
                  onChange={onField}
                >
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                </select>
              </label>

              {user?.role !== "admin" && profile.role === "admin" && (
                <label className="duck-field duck-grid__wide">
                  <span className="duck-label">Admin access code</span>
                  <input
                    className="duck-input"
                    name="accessCode"
                    placeholder="Enter admin access code"
                    value={profile.accessCode}
                    onChange={onField}
                  />
                </label>
              )}
            </div>

            <fieldset className="duck-settings__fieldset">
              <legend className="duck-settings__legend">Change password</legend>

              <div className="duck-grid">
                <label className="duck-field">
                  <span className="duck-label">New password</span>
                  <input
                    className="duck-input"
                    type="password"
                    name="newPassword"
                    placeholder="••••••••"
                    value={profile.newPassword}
                    onChange={onField}
                    autoComplete="new-password"
                  />
                </label>

                <label className="duck-field">
                  <span className="duck-label">Confirm new password</span>
                  <input
                    className="duck-input"
                    type="password"
                    name="confirmPassword"
                    placeholder="••••••••"
                    value={profile.confirmPassword}
                    onChange={onField}
                    autoComplete="new-password"
                  />
                </label>
              </div>
            </fieldset>

            {(localErr || error) && (
              <div className="duck-error" role="alert">
                {toMsg(localErr) || toMsg(error)}
              </div>
            )}
            {okMsg && (
              <div className="duck-success" role="status">
                {okMsg}
              </div>
            )}

            <div className="duck-form__actions">
              <button type="submit" className="duck-btn duck-btn--cta" disabled={loading}>
                {loading ? "Saving…" : "Save profile"}
              </button>
            </div>
          </form>
        </div>
      </main>

      <div className="duck-lilypad duck-lilypad--bl" aria-hidden="true" />
      <div className="duck-lilypad duck-lilypad--tr" aria-hidden="true" />
    </section>
  );
}