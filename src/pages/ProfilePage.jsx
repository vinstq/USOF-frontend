// src/pages/ProfilePage.jsx
import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { me } from "../store/auth";
import { fetchPosts, setParams } from "../store/posts";
import PostCard from "../components/PostCard";
import { getAvatarUrl } from "../utils/avatar";
import { navigate } from "../router";

import "../styles/global.css";
import "../styles/profile.css";

const SORTS = [
  { value: "likes_desc", label: "Most liked" },
  { value: "likes_asc",  label: "Least liked" },
  { value: "date_desc",  label: "Newest" },
  { value: "date_asc",   label: "Oldest" },
];

export default function ProfilePage() {
  const dispatch = useDispatch();
  const { user, loading: authLoading } = useSelector((s) => s.auth);
  const { list, loading: postsLoading, sort, limit, page } = useSelector((s) => s.posts);

  React.useEffect(() => { dispatch(me()); }, [dispatch]);

  React.useEffect(() => {
    if (user?.id) {
      dispatch(setParams({ page: 1, search: "", category: "all", owner: user.id }));
      dispatch(fetchPosts());
    }
  }, [dispatch, user?.id]);

  React.useEffect(() => {
    const selects = Array.from(document.querySelectorAll("select.duck-select--enhanced"));
    const disposers = selects.map((sel) => {
      if (sel.dataset.enhanced === "1") return () => {};
      sel.dataset.enhanced = "1";

      const menu = document.createElement("div");
      menu.className = "duck-menu";
      menu.style.display = "none";
      document.body.appendChild(menu);

      const build = () => {
        menu.innerHTML = "";
        [...sel.options].forEach((opt, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "duck-menu__item";
          btn.textContent = opt.textContent;
          if (opt.selected) btn.setAttribute("aria-selected", "true");
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            sel.selectedIndex = idx;
            sel.dispatchEvent(new Event("change", { bubbles: true }));
            close();
          });
          menu.appendChild(btn);
        });
      };

      const position = () => {
        const r = sel.getBoundingClientRect();
        menu.style.position = "fixed";
        menu.style.left = r.left + "px";
        menu.style.top  = r.top + r.height + 6 + "px";
        menu.style.minWidth = r.width + "px";
      };

      const open = () => {
        build();
        position();
        menu.style.display = "block";
        sel.setAttribute("aria-expanded", "true");
        document.addEventListener("mousedown", onDocClick);
        window.addEventListener("resize", onResize);
        window.addEventListener("scroll", onResize, true);
      };

      const close = () => {
        menu.style.display = "none";
        sel.removeAttribute("aria-expanded");
        document.removeEventListener("mousedown", onDocClick);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("scroll", onResize, true);
      };

      const onDocClick = (e) => {
        if (e.target === sel || menu.contains(e.target)) return;
        close();
      };
      const onResize = () => { if (menu.style.display === "block") position(); };

      const onMouseDown = (e) => {
        e.preventDefault();
        (menu.style.display === "block") ? close() : open();
      };
      const onKeyDown = (e) => {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") { e.preventDefault(); open(); }
        if (e.key === "Escape") close();
      };

      sel.addEventListener("mousedown", onMouseDown);
      sel.addEventListener("keydown", onKeyDown);
      sel.addEventListener("change", build);

      return () => {
        sel.removeEventListener("mousedown", onMouseDown);
        sel.removeEventListener("keydown", onKeyDown);
        sel.removeEventListener("change", build);
        document.removeEventListener("mousedown", onDocClick);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("scroll", onResize, true);
        menu.remove();
        delete sel.dataset.enhanced;
      };
    });

    return () => disposers.forEach((fn) => fn());
  }, []);

  // Обробники сорту та ліміту
  const onSort = (e) => {
    const v = e.target.value;
    dispatch(setParams({ sort: v, page: 1, owner: user?.id }));
    dispatch(fetchPosts());
  };
  const onLimit = (e) => {
    const v = Number(e.target.value);
    dispatch(setParams({ limit: v, page: 1, owner: user?.id }));
    dispatch(fetchPosts());
  };

  const version =
    user?.avatarVersion ??
    user?.avatarUpdatedAt ??
    user?.updated_at ??
    user?.updatedAt ??
    null;

  const avatarSrc = getAvatarUrl(user, version);
  const nick = user?.login || user?.username || "user";
  const initial = (nick || "U").slice(0, 1).toUpperCase();
  const [avatarBroken, setAvatarBroken] = React.useState(false);
  React.useEffect(() => { setAvatarBroken(false); }, [avatarSrc]);

  if (authLoading && !user) {
    return (
      <section className="duck-page">
        <div className="duck-container">
          <div className="duck-loading">Loading profile…</div>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="duck-page">
        <div className="duck-container">
          <div className="duck-card">
            <h2 className="duck-sectionTitle">Profile</h2>
            <div className="duck-empty">You are not logged in.</div>
          </div>
        </div>
      </section>
    );
  }

  const fullName = user.fullName || user.full_name || "";

  const myPosts = (list || []).filter((p) => {
    const ownerId = p?.author_id ?? p?.user_id ?? p?.author?.id ?? p?.user?.id ?? p?.owner_id;
    return String(ownerId) === String(user.id);
  });

  return (
    <section className="duck-page">
      <div className="duck-ripples" aria-hidden="true" />

      <main className="duck-container" aria-label="User profile">
        <header className="duck-profileHead duck-card">
          <div className="duck-profileHead__avatar">
            <div className="duck-avatarCircle" aria-label="User avatar" style={{ width: 84, height: 84 }}>
              {avatarSrc && !avatarBroken ? (
                <img
                  key={avatarSrc}
                  className="duck-avatarCircle__img"
                  src={avatarSrc}
                  alt="avatar"
                  onError={() => setAvatarBroken(true)}
                />
              ) : (
                <div className="duck-avatarCircle__fallback">{initial}</div>
              )}
            </div>
          </div>

          <div className="duck-profileHead__meta">
            <h1 className="duck-profileHead__nick">@{user.login || user.username || "user"}</h1>
            <div className="duck-profileHead__name">{fullName || "—"}</div>
          </div>

          <div className="duck-profileHead__actions">
            <button
              type="button"
              className="duck-btn duck-btn--ghost"
              onClick={() => navigate("/settings")}
              title="Profile settings"
            >
              Profile settings
            </button>
          </div>
        </header>
        <div className="duck-toolbar" aria-label="Profile posts controls">
          <div className="duck-filters">
            <label className="duck-field duck-field--inline">
              <span className="duck-label">Sort</span>
              <select
                className="duck-input duck-select duck-select--enhanced"
                value={sort || "date_desc"}
                onChange={onSort}
                aria-label="Sort my posts"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <section className="duck-profilePosts" aria-label="User posts">
          <div className="duck-sectionHead">
            <h2 className="duck-sectionTitle">My posts</h2>
          </div>

          {postsLoading ? (
            <div className="duck-loading">Loading posts…</div>
          ) : myPosts.length === 0 ? (
            <div className="duck-empty">No posts yet.</div>
          ) : (
            <div className="duck-posts">
              {myPosts.map((p) => (
                <PostCard key={p.id ?? p._id} post={p} />
              ))}
            </div>
          )}
        </section>
      </main>

      <div className="duck-lilypad duck-lilypad--bl" aria-hidden="true" />
      <div className="duck-lilypad duck-lilypad--tr" aria-hidden="true" />
    </section>
  );
}
