import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRoute, navigate } from '../router';
import {
  fetchCategories,
  fetchCategory,
  fetchCategoryPosts,
  createCategory,
  updateCategory,
  deleteCategory
} from '../store/categories';
import PostCard from '../components/PostCard';
import "../styles/global.css";
import "../styles/categories.css";

export default function CategoriesPage() {
  const dispatch = useDispatch();
  const { params } = useRoute([]);
  const categoryParam = params?.category ?? null;

    const { list, byId, postsByCategory, loading, error } = useSelector(s => s.categories || {});
  const catKey = categoryParam != null ? String(categoryParam) : null;  const authUser = useSelector(s => s.auth?.user);
  const isAdmin  = authUser?.role === 'admin';

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState(null);
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [submitErr, setSubmitErr] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => { dispatch(fetchCategories()); }, [dispatch]);

  React.useEffect(() => {
    if (!catKey) return;
    const hasCat = byId[catKey] ?? byId[Number(catKey)];
    if (!hasCat) dispatch(fetchCategory(catKey));
    dispatch(fetchCategoryPosts(catKey));
  }, [dispatch, catKey, byId]);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setSubmitErr(null);
    setModalOpen(true);
  };
  const openEdit = (cat) => {
    setEditingId(cat.id ?? cat._id);
    setTitle(cat.title ?? cat.name ?? '');
    setDescription(cat.description ?? cat.desc ?? '');
    setSubmitErr(null);
    setModalOpen(true);
  };
  const closeModal = () => setModalOpen(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitErr(null);
    if (!title.trim()) { setSubmitErr('Title is required'); return; }
    setSubmitting(true);
    try {
      if (editingId) {
        await dispatch(updateCategory(editingId, { title: title.trim(), description: description.trim() }));
      } else {
        await dispatch(createCategory({ title: title.trim(), description: description.trim() }));
      }
      setModalOpen(false);
    } catch (e2) {
      setSubmitErr(e2?.response?.data?.message || e2.message);
    } finally {
      setSubmitting(false);
    }
  };

  const onDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.title ?? cat.name}"? This cannot be undone.`)) return;
    await dispatch(deleteCategory(cat.id ?? cat._id));
    if (String(categoryParam) === String(cat.id ?? cat._id)) navigate('/categories');
  };

    const postsState = catKey
    ? (postsByCategory[catKey] ?? postsByCategory[Number(catKey)] ?? {})
    : {};  const posts = postsState.list || [];

  return (
    <section className="duck-page">
      <div className="duck-ripples" aria-hidden="true"></div>

      <main className="duck-container duck-cats">
        <div className="duck-cats__head">
          <h1 className="duck-cats__title">Categories</h1>
          {isAdmin && (
            <button className="duck-btn duck-btn--cta" onClick={openCreate}>
              + New category
            </button>
          )}
        </div>

        {loading ? (
          <div className="duck-loading">Loading categories…</div>
        ) : error ? (
          <div className="duck-error">{String(error)}</div>
        ) : (
          <div className="duck-cats__grid">
            <aside className="duck-cats__aside">
              {list.length === 0 ? (
                <div className="duck-empty">No categories yet.</div>
              ) : (
                <ul className="duck-cats__list" aria-label="Categories">
                  {list.map((c) => {
                    const id   = c.id ?? c._id;
                    const name = c.title ?? c.name ?? `#${id}`;
                    const desc = c.description ?? c.desc ?? '';
                    const count = Number(c.postsCount ?? c.posts_count ?? c.count ?? 0);
                    const active = catKey === String(id);

                    return (
                      <li key={String(id)} className={`duck-catItem ${active ? 'is-active' : ''}`}>
                        <article className="duck-catCard">
                          <button
                            className="duck-catCard__main"
                            onClick={() =>
                              navigate('/', { query: { category: String(id), page: 1 } })
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                navigate('/', { query: { category: String(id), page: 1 } });
                              }
                            }}
                            aria-label={`Open posts in ${name}`}
                          >
                            <h3 className="duck-catCard__title">{name}</h3>
                            {desc ? (
                              <p className="duck-catCard__desc">{desc}</p>
                            ) : (
                              <p className="duck-catCard__desc duck-note">No description</p>
                            )}
                          </button>

                          <div className="duck-catCard__meta">
                            {isAdmin && (
                              <div className="duck-actions">
                                <button
                                  className="duck-iconbtn"
                                  title="Edit"
                                  onClick={() => openEdit(c)}
                                >✎</button>
                                <button
                                  className="duck-iconbtn"
                                  title="Delete"
                                  onClick={() => onDelete(c)}
                                >🗑</button>
                              </div>
                            )}
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>

            <section className="duck-cats__posts">
              {categoryParam ? (
                postsState.loading ? (
                  <div className="duck-loading">Loading posts…</div>
                ) : postsState.error ? (
                  <div className="duck-error">{String(postsState.error)}</div>
                ) : posts.length === 0 ? (
                  <div className="duck-empty">No posts in this category.</div>
                ) : (
                  <div className="duck-posts">
                    {posts.map((p) => <PostCard key={p.id ?? p._id} post={p} />)}
                  </div>
                )
              ) : (
                <div className="duck-hint">Choose a category to see its posts.</div>
              )}
            </section>
          </div>
        )}
      </main>

      {isAdmin && modalOpen && (
        <div className="duck-modal duck-modal--open" role="dialog" aria-modal="true" aria-labelledby="cat-title">
          <div
            className="duck-modal__dialog duck-card duck-card--modal"
            role="document"
            onClick={(e)=>e.stopPropagation()}
          >
            <h3 id="cat-title" className="duck-card__title">
              {editingId ? 'Edit category' : 'Create category'}
            </h3>

            <form className="duck-form duck-form--compact" onSubmit={onSubmit} noValidate>
              <label className="duck-field">
                <span className="duck-label">Title</span>
                <input
                  className="duck-input"
                  value={title}
                  onChange={(e)=>setTitle(e.target.value)}
                  placeholder="Category title"
                  required
                  maxLength={60}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Description</span>
                <textarea
                  className="duck-input duck-textarea"
                  rows={4}
                  value={description}
                  onChange={(e)=>setDescription(e.target.value)}
                  placeholder="Optional description"
                />
              </label>

              {submitErr && <div className="duck-error">{submitErr}</div>}

              <div className="duck-form__actions">
                <button type="button" className="duck-btn" onClick={closeModal}>Cancel</button>
                <button type="submit" className="duck-btn duck-btn--cta" disabled={submitting}>
                  {submitting ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>

          <div className="duck-modal__backdrop" aria-hidden="true" onClick={closeModal}></div>
        </div>
      )}
    </section>
  );
}