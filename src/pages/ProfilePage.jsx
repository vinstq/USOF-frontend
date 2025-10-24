import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { me } from "../store/auth";
import { fetchPosts, setParams } from "../store/posts";
import PostCard from "../components/PostCard";
import { getAvatarUrl } from "../utils/avatar";
import { navigate } from "../router";

import "../styles/global.css";
import "../styles/profile.css";

export default function ProfilePage() {
  const dispatch = useDispatch();
  const { user, loading: authLoading } = useSelector((s) => s.auth);
  const { list, loading: postsLoading } = useSelector((s) => s.posts);

  React.useEffect(() => { dispatch(me()); }, [dispatch]);

  React.useEffect(() => {
    if (user?.id) {
      dispatch(setParams({ page: 1, search: "", category: "all", owner: user.id }));
      dispatch(fetchPosts());
    }
  }, [dispatch, user?.id]);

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
