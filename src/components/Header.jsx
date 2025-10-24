import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, navigate } from "../router";
import { logout } from "../store/auth";
import { setParams, fetchPosts } from "../store/posts";
import { getAvatarUrl } from "../utils/avatar";
import "../styles/header.css";

function Avatar({ user }) {
  const version =
    user?.avatarVersion ??
    user?.avatarUpdatedAt ??
    user?.updated_at ??
    user?.updatedAt ??
    null;

  const src = getAvatarUrl(user, version);
  const [broken, setBroken] = React.useState(false);
  React.useEffect(() => { setBroken(false); }, [src]);

  const label  = (user?.login ?? user?.username ?? user?.nick ?? user?.name ?? "U").trim();
  const letter = label.charAt(0).toUpperCase();

  return (
    <div
      title={label}
      aria-label="User avatar"
      className="duck-avatarWrap"
    >
      {src && !broken ? (
        <img
          key={src}
          src={src}
          alt={`${label} avatar`}
          className="duck-avatarImg"
          onError={() => setBroken(true)}
          loading="lazy"
        />
      ) : (
        <span className="duck-avatarFallback">{letter}</span>
      )}
    </div>
  );
}

export default function Header() {
  const dispatch = useDispatch();
  const { user, role } = useSelector((s) => s.auth);
  const search = useSelector((s) => s.posts.search) ?? "";

  const [menuOpen, setMenuOpen] = React.useState(false);
  const isAuthed = Boolean(user);
  const roleDisplay = (user?.role ?? role ?? "user").toLowerCase();
  const isAdmin = roleDisplay === "admin";

  React.useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const timer = React.useRef(null);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const onSearchChange = (e) => {
    const v = e.target.value;
    dispatch(setParams({ search: v, page: 1 }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      navigate("/", { query: { q: v || undefined } });
      dispatch(fetchPosts());
    }, 300);
  };

  const onSearchSubmit = (e) => {
    e.preventDefault();
    navigate("/", { query: { q: search || undefined } });
    dispatch(setParams({ page: 1 }));
    dispatch(fetchPosts());
    setMenuOpen(false);
  };

  const onLogout = async () => {
    await dispatch(logout());
    navigate("/");
    setMenuOpen(false);
  };

  return (
    <>
      <header className="duck-header" role="banner">
        <Link to="/" className="duck-brandLink" aria-label="DuckDebug home" onClick={() => setMenuOpen(false)}>
          <img className="duck-logo" src="/assets/icons/duck_debug_icon.png" width="36" height="36" alt="DuckDebug logo" />
          <span className="duck-brandName">DuckDebug</span>
        </Link>

        <button
          className="duck-burger"
          type="button"
          aria-label="Open menu"
          aria-controls="duck-mobile-menu"
          aria-expanded={menuOpen ? "true" : "false"}
          onClick={() => setMenuOpen(true)}
        >
          <svg className="solid-menu-icon" width="24" height="24">
            <path d="M4 6h16M4 12h16M4 18h16"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>

        <nav className="duck-mainNav" aria-label="Primary">
          <Link to="/" className="duck-link duck-mainNav__link">Home</Link>
          <Link to="/categories" className="duck-link duck-mainNav__link">Categories</Link>
          {isAdmin && <Link to="/admin/users" className="duck-link duck-mainNav__link">Users list</Link>}
        </nav>

        <form id="header-search" className="duck-search" role="search" aria-label="Search posts" onSubmit={onSearchSubmit}>
          <input
            className="duck-input duck-search__input"
            name="q"
            placeholder="Search posts…"
            aria-label="Search posts"
            value={search}
            onChange={onSearchChange}
          />
          <button className="duck-btn duck-btn--cta duck-search__btn" type="submit">Search</button>
        </form>

        <nav className="duck-user" aria-label="User menu">
          {!isAuthed ? (
            <div className="duck-user__guest">
              <Link className="duck-link" to="/login">Sign in</Link>
              <Link className="duck-btn duck-btn--cta" to="/register">Create account</Link>
            </div>
          ) : (
            <div className="duck-user__authed">
              <Link className="duck-user__profile" to="/profile" title="Open profile">
                <Avatar user={user} />
                <div className="duck-user__meta">
                  <span className="duck-user__nick">@{user?.login ?? user?.username ?? "user"}</span>
                  <span className="duck-badge duck-badge--role">{roleDisplay}</span>
                </div>
              </Link>
              <button className="duck-btn" type="button" onClick={onLogout}>Log out</button>
            </div>
          )}
        </nav>
      </header>

      <div
        className={`duck-drawer__backdrop ${menuOpen ? "is-open" : ""}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
      />
      <aside
        id="duck-mobile-menu"
        className={`duck-drawer ${menuOpen ? "is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Main menu"
      >
        <div className="duck-drawer__head">
          <span className="duck-brandName">DuckDebug</span>
          <button
            className="duck-drawer__close"
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            ✕
          </button>
        </div>

        <nav className="duck-drawer__nav">
          <Link to="/" onClick={() => setMenuOpen(false)}>Home</Link>
          <Link to="/categories" onClick={() => setMenuOpen(false)}>Categories</Link>
          {isAdmin && <Link to="/admin/users" onClick={() => setMenuOpen(false)}>Users list</Link>}
        </nav>

        <form className="duck-drawer__search" role="search" onSubmit={onSearchSubmit}>
          <input
            className="duck-input"
            name="mq"
            placeholder="Search posts…"
            value={search}
            onChange={onSearchChange}
          />
          <button className="duck-btn duck-btn--cta" type="submit">Search</button>
        </form>

        <div className="duck-drawer__auth">
          {!isAuthed ? (
            <>
              <Link className="duck-btn" to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
              <Link className="duck-btn duck-btn--cta" to="/register" onClick={() => setMenuOpen(false)}>Create account</Link>
            </>
          ) : (
            <>
              <Link className="duck-user__profile duck-drawer__profile" to="/profile" onClick={() => setMenuOpen(false)}>
                <Avatar user={user} />
                <div className="duck-user__meta">
                  <span className="duck-user__nick">@{user?.login ?? user?.username ?? "user"}</span>
                  <span className="duck-badge duck-badge--role">{roleDisplay}</span>
                </div>
              </Link>
              <button className="duck-btn" type="button" onClick={onLogout}>Log out</button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
