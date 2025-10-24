// src/pages/AdminUsersPage.jsx
import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchUsers, createUser, deleteUserById } from "../store/adminUsers";
import { navigate } from "../router";
import api from "../api/axios";

import "../styles/global.css";
import "../styles/admin-users.css";

const toMsg = (e) =>
  typeof e === "string" ? e : e?.message || e?.error || e?.code || (e ? JSON.stringify(e) : "");

export default function AdminUsersPage() {
  const dispatch = useDispatch();
  const { items = [], loading, error, total, page: storePage } = useSelector((s) => s.adminUsers);
  const me = useSelector((s) => s.auth?.user);

  // локальна пагінація (на боці бекенда — через thunk)
  const PAGE_SIZE = 15;
  const [page, setPage] = React.useState(storePage || 1);

  React.useEffect(() => {
    dispatch(fetchUsers({ page, limit: PAGE_SIZE }));
  }, [dispatch, page]);

  React.useEffect(() => {
    const totalPages = Math.max(1, Math.ceil((total || 0) / PAGE_SIZE));
    if (page > totalPages) setPage(totalPages);
  }, [total, page]);

  // ================== СТАН МОДАЛКИ РЕДАГУВАННЯ ==================
  const [editOpen, setEditOpen] = React.useState(false);
  const [editSaving, setEditSaving] = React.useState(false);
  const [editErr, setEditErr] = React.useState(null);
  const [editForm, setEditForm] = React.useState({
    id: null,
    login: "",
    full_name: "",
    email: "",
    role: "user",
  });

  const openEdit = (u) => {
    setEditErr(null);
    setEditForm({
      id: u.id ?? u._id,
      login: u.login ?? u.username ?? "",
      full_name:
        u.full_name ??
        u.fullName ??
        u.name ??
        [u.firstName ?? u.first_name, u.lastName ?? u.last_name].filter(Boolean).join(" "),
      email: u.email ?? "",
      role: (u.role || "user").toLowerCase() === "admin" ? "admin" : "user",
    });
    setEditOpen(true);
  };

  const closeEdit = () => {
    if (editSaving) return;
    setEditOpen(false);
    setEditErr(null);
  };

  const onEditField = (e) => setEditForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submitEdit = async (e) => {
    e.preventDefault();
    if (!editForm.id) return;

    setEditErr(null);
    setEditSaving(true);
    try {
      // мінімальне очищення/приведення
      const body = {
        login: (editForm.login || "").trim(),
        full_name: (editForm.full_name || "").trim(),
        email: (editForm.email || "").trim(),
        role: editForm.role === "admin" ? "admin" : "user",
      };

      if (!body.login || !body.email) {
        throw new Error("Login та Email є обовʼязковими.");
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
        throw new Error("Invalid email.");
      }

      await api.patch(`/users/${encodeURIComponent(editForm.id)}`, body, {
        headers: { "Content-Type": "application/json" },
      });

      setEditOpen(false);
      // оновлюємо поточну сторінку
      dispatch(fetchUsers({ page, limit: PAGE_SIZE }));
    } catch (err) {
      setEditErr(toMsg(err?.response?.data?.message || err?.response?.data || err));
    } finally {
      setEditSaving(false);
    }
  };
  // ===============================================================

  const [form, setForm] = React.useState({
    login: "",
    full_name: "",
    email: "",
    role: "user",
    password: "",
    confirm: "",
  });
  const [localErr, setLocalErr] = React.useState(null);
  const [ok, setOk] = React.useState(null);

  const onField = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLocalErr(null);
    setOk(null);

    if (!form.login || !form.full_name || !form.email || !form.password || !form.confirm) {
      setLocalErr("Заповни всі поля.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setLocalErr("Invalid email.");
      return;
    }
    if (form.password.length < 6) return setLocalErr("Пароль має містити щонайменше 6 символів.");
    if (form.password !== form.confirm) return setLocalErr("Паролі не співпадають.");

    const payload = {
      login: form.login.trim(),
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      role: form.role === "admin" ? "admin" : "user",
      password: form.password,
      confirm_password: form.confirm,
    };

    const res = await dispatch(createUser(payload));
    if (res?.ok) {
      setOk("Користувача створено.");
      setForm({ login: "", full_name: "", email: "", role: "user", password: "", confirm: "" });
      setPage(1);
      dispatch(fetchUsers({ page: 1, limit: PAGE_SIZE }));
    } else {
      setLocalErr(toMsg(res?.message));
    }
  };

  const doDelete = async (id) => {
    if (String(me?.id) === String(id)) {
      alert("Неможливо видалити власний обліковий запис.");
      return;
    }
    if (!window.confirm("Видалити користувача?")) return;
    const res = await dispatch(deleteUserById(id));
    if (!res?.ok) {
      alert(toMsg(res?.message));
    } else {
      dispatch(fetchUsers({ page, limit: PAGE_SIZE }));
    }
  };

  if (me?.role !== "admin") {
    return <section className="duck-container duck-note duck-note--warning">Доступ заборонено.</section>;
  }

  const totalPages = Math.max(1, Math.ceil((total || 0) / PAGE_SIZE));

  return (
    <section className="duck-page duck-container duck-adminUsers">
      <div className="duck-card">
        <h3 className="duck-card__title">Create new user</h3>

        <form className="duck-form duck-form--compact duck-adminUsers__form" onSubmit={submit} noValidate>
          <label className="duck-field">
            <span className="duck-label">Login</span>
            <input
              className="duck-input"
              name="login"
              placeholder="login"
              value={form.login}
              onChange={onField}
              required
              autoComplete="off"
            />
          </label>

          <label className="duck-field">
            <span className="duck-label">Full name</span>
            <input
              className="duck-input"
              name="full_name"
              placeholder="full name"
              value={form.full_name}
              onChange={onField}
              autoComplete="name"
            />
          </label>

          <label className="duck-field">
            <span className="duck-label">Email</span>
            <input
              className="duck-input"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={onField}
              required
              autoComplete="email"
            />
          </label>

          <label className="duck-field">
            <span className="duck-label">Role</span>
            <select className="duck-input duck-select" name="role" value={form.role} onChange={onField}>
              <option value="user">user</option>
              <option value="admin">admin</option>
            </select>
          </label>

          <label className="duck-field">
            <span className="duck-label">Password</span>
            <input
              className="duck-input"
              type="password"
              name="password"
              placeholder="••••••••"
              value={form.password}
              onChange={onField}
              required
              autoComplete="new-password"
            />
          </label>

          <label className="duck-field">
            <span className="duck-label">Confirm password</span>
            <input
              className="duck-input"
              type="password"
              name="confirm"
              placeholder="••••••••"
              value={form.confirm}
              onChange={onField}
              required
              autoComplete="new-password"
            />
          </label>

          {(localErr || ok) && (
            <div className="duck-adminUsers__formNote">
              {localErr && <div className="duck-error">{localErr}</div>}
              {ok && <div className="duck-success">{ok}</div>}
            </div>
          )}

          <div className="duck-form__actions">
            <button type="submit" className="duck-btn duck-btn--cta" disabled={loading}>
              {loading ? "Creating…" : "Create"}
            </button>
          </div>
        </form>
      </div>

      <div className="duck-card">
        <div className="duck-card__head duck-adminUsers__listHead">
          <h3 className="duck-card__title">All users</h3>
          <div className="duck-adminUsers__listMeta">
            {loading && <span className="duck-note">Loading…</span>}
            {error && <span className="duck-error">{error}</span>}
            <span className="duck-note">Total: {total ?? 0}</span>
          </div>
        </div>

        {!items.length && !loading ? (
          <div className="duck-empty">No users yet.</div>
        ) : (
          <div className="duck-table duck-adminUsers__table" role="table" aria-label="Users list">
            <div className="duck-table__head" role="rowgroup">
              <div className="duck-table__row" role="row">
                <div className="duck-table__cell duck-table__cell--head" role="columnheader">ID</div>
                <div className="duck-table__cell duck-table__cell--head" role="columnheader">Login</div>
                <div className="duck-table__cell duck-table__cell--head" role="columnheader">Full name</div>
                <div className="duck-table__cell duck-table__cell--head" role="columnheader">Email</div>
                <div className="duck-table__cell duck-table__cell--head" role="columnheader">Role</div>
                <div className="duck-table__cell duck-table__cell--head" role="columnheader">Rating</div>
                <div className="duck-table__cell duck-table__cell--head" role="columnheader">Actions</div>
              </div>
            </div>

            <div className="duck-table__body" role="rowgroup">
              {items.map((u) => {
                const id = u.id ?? u._id;
                const login = u.login ?? u.username ?? `user#${id}`;
                const fullName =
                  u.full_name ??
                  u.fullName ??
                  u.name ??
                  [u.firstName ?? u.first_name, u.lastName ?? u.last_name].filter(Boolean).join(" ");
                const email = u.email ?? "—";
                const role = (u.role || "user").toLowerCase();
                const rating = Number(u.rating ?? u.karma ?? u.score ?? 0);

                return (
                  <div className="duck-table__row" role="row" key={String(id)}>
                    <div className="duck-table__cell" role="cell">{id}</div>
                    <div className="duck-table__cell" role="cell">
                      <button
                        className="duck-link duck-link--button"
                        onClick={() => navigate(`/profile/${id}`)}
                        title="Open profile"
                      >
                        @{login}
                      </button>
                    </div>
                    <div className="duck-table__cell" role="cell">{fullName || "—"}</div>
                    <div className="duck-table__cell" role="cell">{email}</div>
                    <div className="duck-table__cell" role="cell">
                      <span className={`duck-badge duck-badge--role ${role === "admin" ? "is-admin" : ""}`}>
                        {role}
                      </span>
                    </div>
                    <div className="duck-table__cell" role="cell">⭐ {rating}</div>
                    <div className="duck-table__cell duck-adminUsers__actions" role="cell">
                      {/* NEW: Edit */}
                      <button
                        className="duck-btn"
                        onClick={() => openEdit(u)}
                        title="Edit user"
                        style={{ marginRight: 8 }}
                      >
                        Edit
                      </button>

                      {/* Delete */}
                      <button
                        className="duck-btn duck-btn--danger"
                        onClick={() => doDelete(id)}
                        disabled={loading || String(me?.id) === String(id)}
                        title={String(me?.id) === String(id) ? "You cannot delete yourself" : "Delete user"}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {totalPages > 1 && (
          <div className="duck-pagination duck-pagination--compact">
            <button
              className="duck-pagebtn"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              ← Prev
            </button>

            <span className="duck-pageinfo">Page {page} / {totalPages}</span>

            <button
              className="duck-pagebtn"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* =================== МОДАЛКА РЕДАГУВАННЯ =================== */}
      {editOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closeEdit}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,.4)",
            display: "grid",
            placeItems: "center",
            zIndex: 1300
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="duck-card"
            style={{ width: "min(520px, 92vw)" }}
          >
            <div className="duck-card__head">
              <h3 className="duck-card__title">Edit user #{editForm.id}</h3>
            </div>

            <form className="duck-form duck-form--compact" onSubmit={submitEdit}>
              <label className="duck-field">
                <span className="duck-label">Login</span>
                <input
                  className="duck-input"
                  name="login"
                  value={editForm.login}
                  onChange={onEditField}
                  required
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Full name</span>
                <input
                  className="duck-input"
                  name="full_name"
                  value={editForm.full_name}
                  onChange={onEditField}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Email</span>
                <input
                  className="duck-input"
                  type="email"
                  name="email"
                  value={editForm.email}
                  onChange={onEditField}
                  required
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Role</span>
                <select
                  className="duck-input duck-select"
                  name="role"
                  value={editForm.role}
                  onChange={onEditField}
                >
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                </select>
              </label>

              {editErr && <div className="duck-error" style={{ marginTop: 6 }}>{editErr}</div>}

              <div className="duck-form__actions" style={{ marginTop: 8 }}>
                <button type="button" className="duck-btn" onClick={closeEdit} disabled={editSaving}>
                  Cancel
                </button>
                <button type="submit" className="duck-btn duck-btn--cta" disabled={editSaving}>
                  {editSaving ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ========================================================== */}
    </section>
  );
}
