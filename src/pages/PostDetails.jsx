import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { navigate } from '../router';
import Comment from '../components/Comment';
import api from '../api/axios';
import { getAvatarUrl } from '../utils/avatar';

import {
  fetchPost,
  fetchPostLikes,
  fetchPostCommentsCount,
  updatePost,
  deletePost,
  likePost,
  dislikePost,
  patchPostLocal,
  setPostStatus,
} from '../store/posts';

import { fetchComments, addComment } from '../store/comments';
import { fetchUserById } from '../store/users';
import { fetchCategories } from '../store/categories';

import '../styles/global.css';
import '../styles/post-details.css';

const REACT_MSG = 'Log in or sign up to leave a reaction';

const formatDate = (raw) => {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy}, ${hh}:${mi}:${ss}`;
};

export default function PostDetails({ id }) {
  const dispatch   = useDispatch();
  const post       = useSelector(s => s.posts.current);
  const authUser   = useSelector(s => s.auth.user);
  const comments   = useSelector(s => s.comments.byPost[id] || []);
  const cmtLoading = useSelector(s => s.comments.loading);

  const usersById      = useSelector(s => s.users?.byId || {});
  const categoriesById = useSelector(s => s.categories?.byId || {});
  const categoriesList = useSelector(s => s.categories?.list || []);

  const [editOpen, setEditOpen]           = React.useState(false);
  const [editTitle, setEditTitle]         = React.useState('');
  const [editContent, setEditContent]     = React.useState('');
  const [editActive, setEditActive]       = React.useState(true);
  const [editCategoryId, setEditCategoryId] = React.useState(null);
  const [saving, setSaving]               = React.useState(false);
  const [saveErr, setSaveErr]             = React.useState(null);

  const [text, setText]                   = React.useState('');
  const [replyTo, setReplyTo]             = React.useState(null); 

  const [showAuthModal, setShowAuthModal] = React.useState(false);
  const isAuthed = !!authUser;
  const isAdmin  = (authUser?.role === 'admin');

  const [confirmBox, setConfirmBox] = React.useState({
    open: false,
    title: 'Confirm action',
    message: '',
    onYes: null,
    onNo: null,
  });

  const confirm = React.useCallback((message, title = 'Confirm action') => {
    return new Promise((resolve) => {
      setConfirmBox({
        open: true,
        title,
        message,
        onYes: () => { setConfirmBox((b)=>({ ...b, open:false })); resolve(true); },
        onNo:  () => { setConfirmBox((b)=>({ ...b, open:false })); resolve(false); },
      });
    });
  }, []);

  React.useEffect(() => {
    dispatch(fetchPost(id));
    dispatch(fetchComments(id));
    dispatch(fetchPostLikes(id));
    dispatch(fetchPostCommentsCount(id));
    dispatch(fetchCategories());
  }, [dispatch, id]);

  React.useEffect(() => {
    if (!post) return;

    setEditTitle(post.title ?? '');
    setEditContent(post.content ?? post.description ?? '');

    const isActive =
      typeof post.isActive === 'boolean'
        ? post.isActive
        : (post.status ? String(post.status).toLowerCase() === 'active' : true);
    setEditActive(isActive);

    const categoriesRaw = Array.isArray(post.categories) ? post.categories : [];
    const firstCatIdFromArray =
      categoriesRaw[0] && (categoriesRaw[0].id ?? categoriesRaw[0]._id ?? categoriesRaw[0].slug ?? null);
    const initialCatId =
      firstCatIdFromArray ??
      post.category_id ?? post.categoryId ?? post.category?.id ?? post.category?._id ?? null;
    setEditCategoryId(initialCatId ?? '');

    const authorId =
      post.author_id ?? post.user_id ?? post.author?.id ?? post.user?.id ?? null;
    if (authorId && !usersById[authorId]) {
      dispatch(fetchUserById(authorId));
    }
  }, [post, usersById, dispatch]);

  if (!post) {
    return (
      <section className="duck-page duck-container">
        <div className="duck-loading">Loading…</div>
      </section>
    );
  }

  const postId   = post.id ?? post._id ?? id;
  const ownerId  = post.author_id ?? post.user_id ?? post.author?.id ?? post.user?.id ?? null;
  const isOwner  = !!(authUser && ownerId && String(authUser.id) === String(ownerId));

  const metrics       = post.reactions || post.votes || post.metrics || {};
  const likeCount     = Number(post.likesCount ?? post.likes ?? metrics.likes ?? 0);
  const dislikeCount  = Number(post.dislikesCount ?? post.dislikes ?? metrics.dislikes ?? 0);
  const myReaction    = post.myReaction ?? null;
  const isLikedByMe   = myReaction === 'like';
  const isDislikedByMe= myReaction === 'dislike';

  const categoriesRaw = Array.isArray(post.categories) ? post.categories : [];
  const toId   = (c) => (c && typeof c === 'object' ? (c.id ?? c._id ?? c.slug ?? null) : c ?? null);
  const toName = (c) => (c && typeof c === 'object' ? (c.name ?? c.title ?? c.slug ?? null) : null);

  const firstCatIdFromArray   = toId(categoriesRaw[0]);
  const firstCatNameFromArray = toName(categoriesRaw[0]);

  const fallbackCategoryId =
    post.category_id ?? post.categoryId ?? post.category?._id ?? post.category?.id ?? null;

  const resolvedCategoryId = firstCatIdFromArray ?? fallbackCategoryId;

  const categoryObj =
    (firstCatNameFromArray ? categoriesRaw[0] : null) ||
    (resolvedCategoryId != null && (
      categoriesById[resolvedCategoryId] ??
      categoriesById[String(resolvedCategoryId)] ??
      categoriesById[Number(resolvedCategoryId)]
    )) ||
    (resolvedCategoryId != null && categoriesList.find(
      (c) => String(c.id ?? c._id ?? c.slug) === String(resolvedCategoryId)
    )) ||
    post.category || null;

  const categoryName =
    firstCatNameFromArray ||
    categoryObj?.name || categoryObj?.title || post.categoryName || 'Uncategorized';

  const author = ownerId ? usersById[ownerId] : post.author || post.user || null;
  const authorLogin  = author?.login ?? author?.username ?? author?.name ?? 'user';
  const authorAvatar = getAvatarUrl(author);

  const rawDate =
    post.published_at ?? post.publishedAt ??
    post.created_at   ?? post.createdAt   ??
    post.date         ?? post.created     ??
    post.updated_at   ?? post.updatedAt   ?? null;
  const dateStr = formatDate(rawDate);

  const sendReaction = async (type) => {
    const url = `/posts/${encodeURIComponent(postId)}/like`;
    if (type === 'none') await api.delete(url);
    else await api.post(url, { type });
  };

  const patchStatus = async (nextActive) => {
    const nextStatus = nextActive ? 'active' : 'inactive';

    setEditActive(nextActive);
    dispatch(patchPostLocal(postId, {
      isActive: nextActive,
      status: nextStatus,
    }));

    try {
      await dispatch(setPostStatus(postId, nextStatus));
    } catch (e) {
      const prev = !nextActive;
      setEditActive(prev);
      dispatch(patchPostLocal(postId, {
        isActive: prev,
        status: prev ? 'active' : 'inactive',
      }));
      alert(e?.response?.data?.message || e.message || 'Failed to update status');
    }
  };

  const requireAuth = () => {
    if (!isAuthed) { setShowAuthModal(true); return false; }
    return true;
  };

  const onLike = async () => {
    if (!requireAuth()) return;
    if (isLikedByMe) {
      dispatch(patchPostLocal(postId, {
        myReaction: null,
        likesCount: Math.max(0, likeCount - 1),
        reactions: { ...(post.reactions||{}), likes: Math.max(0, likeCount - 1) }
      }));
      try {
        await sendReaction('none');
        dispatch(fetchPostLikes(postId));
      } catch {
        dispatch(patchPostLocal(postId, {
          myReaction: 'like',
          likesCount: likeCount,
          reactions: { ...(post.reactions||{}), likes: likeCount }
        }));
      }
      return;
    }
    if (isDislikedByMe) {
      dispatch(patchPostLocal(postId, {
        myReaction: 'like',
        likesCount: likeCount + 1,
        dislikesCount: Math.max(0, dislikeCount - 1),
        reactions: { ...(post.reactions||{}), likes: likeCount + 1, dislikes: Math.max(0, dislikeCount - 1) }
      }));
      try { await sendReaction('like'); } catch { dispatch(fetchPost(postId)); }
      return;
    }
    dispatch(likePost(postId));
    dispatch(fetchPostLikes(postId));
  };

  const onDislike = async () => {
    if (!requireAuth()) return;
    if (isDislikedByMe) {
      dispatch(patchPostLocal(postId, {
        myReaction: null,
        dislikesCount: Math.max(0, dislikeCount - 1),
        reactions: { ...(post.reactions||{}), dislikes: Math.max(0, dislikeCount - 1) }
      }));
      try {
        await sendReaction('none');
        dispatch(fetchPostLikes(postId));
      } catch {
        dispatch(patchPostLocal(postId, {
          myReaction: 'dislike',
          dislikesCount: dislikeCount,
          reactions: { ...(post.reactions||{}), dislikes: dislikeCount }
        }));
      }
      return;
    }
    if (isLikedByMe) {
      dispatch(patchPostLocal(postId, {
        myReaction: 'dislike',
        likesCount: Math.max(0, likeCount - 1),
        dislikesCount: dislikeCount + 1,
        reactions: { ...(post.reactions||{}), likes: Math.max(0, likeCount - 1), dislikes: dislikeCount + 1 }
      }));
      try { await sendReaction('dislike'); } catch { dispatch(fetchPost(postId)); }
      return;
    }
    dispatch(dislikePost(postId));
    dispatch(fetchPostLikes(postId));
  };

  const onSave = async (e) => {
    e.preventDefault();
    setSaveErr(null);
    setSaving(true);

    const payload = {};

    if (isOwner) {
      payload.title   = (editTitle ?? '').trim();
      payload.content = (editContent ?? '').trim();
    }
    if (editCategoryId != null && editCategoryId !== '') {
      payload.category_id = Number(editCategoryId);
    }

    try {
      await dispatch(updatePost(postId, payload));
      setEditOpen(false);
    } catch (err) {
      setSaveErr(err?.response?.data?.message || err?.message);
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!isOwner && !isAdmin) return;
    const ok = await confirm('Delete this post? This action cannot be undone.', 'Delete post');
    if (!ok) return;
    await dispatch(deletePost(postId));
    navigate('/');
  };

  const commentsCount =
    Number(post.commentsCount ?? post.comments_count ?? post.metrics?.comments ?? comments.length ?? 0);

  const statusBadge =
    typeof post.isActive === 'boolean'
      ? (post.isActive ? 'active' : 'inactive')
      : (post.status || 'active');

  return (
    <section className="duck-page duck-container duck-post">
      <div className="duck-ripples" aria-hidden="true" />
      <div className="duck-lilypad duck-lilypad--tr" aria-hidden="true" />
      <div className="duck-lilypad duck-lilypad--bl" aria-hidden="true" />

      <header className="duck-post__head">
  <div className="duck-post__row duck-post__row--top">
    <div className="duck-post__titleWrap">
      <h1 className="duck-post__title">{post.title}</h1>
      <span className={`duck-status ${statusBadge === 'active' ? 'is-active' : 'is-inactive'}`}>
        {statusBadge}
      </span>
    </div>

    <div className="duck-post__actionsRight">
      <span className="duck-quack" aria-hidden="true">quack!</span>

      {(isOwner || isAdmin) && (
        <>
          <button className="duck-btn" onClick={() => setEditOpen(true)}>Edit</button>
          <button className="duck-btn duck-btn--danger" onClick={onDelete}>Delete</button>
        </>
      )}
    </div>
  </div>

  <div className="duck-post__meta">
    <span className="duck-author">
      {authorAvatar ? (
        <img className="duck-author__avatar" src={authorAvatar} alt={`${authorLogin} avatar`} />
      ) : (
        <span className="duck-author__avatar duck-author__avatar--fallback">
          {(authorLogin || 'U').slice(0,1).toUpperCase()}
        </span>
      )}
      <b className="duck-author__login">@{authorLogin}</b>
    </span>

    {dateStr && (
      <>
        <span className="duck-post__dot">•</span>
        <time className="duck-post__time" dateTime={String(post.createdAt || post.created_at)}>
          {dateStr}
        </time>
      </>
    )}

    <span className="duck-post__dot">•</span>
    <span className="duck-badge duck-badge--category"> {categoryName}</span>
  </div>
</header>
      <article className="duck-card duck-post__content">
        {'content' in post
          ? <div className="duck-post__html" dangerouslySetInnerHTML={{ __html: post.content }} />
          : <p className="duck-post__text">{post.description ?? post.body ?? ''}</p>
        }
      </article>

      <div className="duck-reactions">
        <button
          onClick={onLike}
          title={isLikedByMe ? 'Remove like' : 'Like'}
          className={`duck-react duck-react--like ${isLikedByMe ? 'is-on' : ''}`}
        >
           <img src="/assets/icons/like.svg" alt="" width="16" height="16" className="icon" /> <span className="duck-react__count">{Number.isFinite(likeCount) ? likeCount : 0}</span>
        </button>

        <button
          onClick={onDislike}
          title={isDislikedByMe ? 'Remove dislike' : 'Dislike'}
          className={`duck-react duck-react--dislike ${isDislikedByMe ? 'is-on' : ''}`}
        >
           <img src="/assets/icons/dislike.svg" alt="" width="16" height="16" className="icon" /> <span className="duck-react__count">{Number.isFinite(dislikeCount) ? dislikeCount : 0}</span>
        </button>
      </div>

      <section className="duck-comments">
        <header className="duck-comments__head">
          <h3 className="duck-card__title">Comments</h3>
          <span className="duck-comments__count">{Number.isFinite(commentsCount) ? commentsCount : 0}</span>
        </header>

        {isAuthed ? (
          <form
            className="duck-form duck-comments__form"
            onSubmit={e => {
              e.preventDefault();
              if (!requireAuth()) return;
              if (!text.trim()) return;
              const payload = { content: text.trim() };
              if (replyTo?.id) payload.parent_id = replyTo.id;
              dispatch(addComment(postId, payload));
              setText('');
              setReplyTo(null);
            }}
            noValidate
          >
            {replyTo && (
              <div className="duck-replybar">
                Replying to <strong>@{replyTo.authorLogin || 'user'}</strong>
                <button
                  type="button"
                  className="duck-replybar__close"
                  onClick={() => setReplyTo(null)}
                  aria-label="Cancel reply"
                  title="Cancel reply"
                >✕</button>
              </div>
            )}

            <label className="duck-field">
              <span className="duck-label">{replyTo ? `Reply to @${replyTo.authorLogin || 'user'}` : 'Add a comment'}</span>
              <textarea
                className="duck-input duck-textarea"
                rows={4}
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Share your thoughts…"
                required
              />
            </label>
            <div className="duck-form__actions">
              <button type="submit" className="duck-btn duck-btn--cta">Publish</button>
            </div>
          </form>
        ) : (
          <div className="duck-note duck-note--tip">
            Sign in to join the discussion.{" "}
            <button className="duck-link duck-link--button" onClick={() => navigate('/login')}>Sign in</button>
          </div>
        )}

        {cmtLoading ? (
          <div className="duck-loading">Loading comments…</div>
        ) : (comments && comments.length > 0) ? (
          <div className="duck-thread">
            {(comments || [])
              .filter(Boolean)
              .filter(n => (n?.id ?? n?._id))
              .slice()
              .sort((a, b) => {
                const likes = (n) => Number(n.likesCount ?? n.reactions?.likes ?? 0);
                const time  = (n) => {
                  const t = n.published_at ?? n.publishedAt ?? n.created_at ?? n.createdAt ?? n.date ?? 0;
                  const d = t ? new Date(t) : null;
                  return d && !Number.isNaN(d.getTime()) ? d.getTime() : 0;
                };

                const dl = likes(b) - likes(a);   
                if (dl !== 0) return dl;
                return time(b) - time(a);        
              })
              .map(n => (
                <Comment
                  key={String(n.id ?? n._id)}
                  node={n}
                  postId={postId}
                  requireAuth={requireAuth}
                  confirm={confirm}
                  onReply={(target) => {
                    const cid = String(target?.id ?? target?._id ?? n.id ?? n._id);
                    const login =
                      target?.author?.login ?? target?.author?.username ?? target?.author?.name ??
                      target?.user?.login   ?? target?.user?.username   ?? target?.user?.name   ??
                      target?.authorLogin   ?? target?.userLogin        ??
                      target?.login         ?? target?.username         ?? target?.name ?? 'user';
                    setReplyTo({ id: cid, authorLogin: login });
                    queueMicrotask(() => {
                      const ta = document.querySelector('.duck-comments__form textarea');
                      ta && ta.focus();
                    });
                  }}
                />
              ))}
          </div>
        ) : (
          <div className="duck-empty">No comments yet.</div>
        )}
      </section>

      {editOpen && (
        <div className="duck-modal duck-modal--open" role="dialog" aria-modal="true" aria-labelledby="edit-title" onClick={() => setEditOpen(false)}>
          <div className="duck-modal__dialog duck-card duck-card--modal" role="document" onClick={(e)=>e.stopPropagation()}>
            <h3 id="edit-title" className="duck-card__title">Edit post</h3>

            <form className="duck-form duck-form--compact" onSubmit={onSave} noValidate>
              <label className="duck-field">
                <span className="duck-label">Title</span>
                <input
                  className="duck-input"
                  value={editTitle}
                  onChange={e=>setEditTitle(e.target.value)}
                  placeholder="Title"
                  required
                  disabled={!isOwner}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Content</span>
                <textarea
                  className="duck-input duck-textarea"
                  rows={8}
                  value={editContent}
                  onChange={e=>setEditContent(e.target.value)}
                  placeholder="Content / Description"
                  required
                  disabled={!isOwner}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Category</span>
                <select
                  className="duck-input duck-select"
                  value={editCategoryId ?? ''}
                  onChange={(e)=> setEditCategoryId(e.target.value ? Number(e.target.value) : '')}
                >
                  <option value="">— Select category —</option>
                  {(categoriesList || []).map(c => {
                    const cid = String(c.id ?? c._id);
                    const name = c.name ?? c.title ?? `#${cid}`;
                    return <option key={cid} value={cid}>{name}</option>;
                  })}
                </select>
              </label>

              <label className="duck-switch">
                <input
                  type="checkbox"
                  checked={editActive}
                  onChange={e => {
                    const next = e.target.checked;
                    setEditActive(next);
                    patchStatus(next);
                  }}
                />
                <span>Active</span>
              </label>

              {saveErr && <div className="duck-error">{saveErr}</div>}

              <div className="duck-form__actions">
                <button type="button" className="duck-btn" onClick={()=>setEditOpen(false)}>Cancel</button>
                <button type="submit" className="duck-btn duck-btn--cta" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
              </div>
            </form>
          </div>

          <div className="duck-modal__backdrop" aria-hidden="true" />
        </div>
      )}

      {confirmBox.open && (
        <div className="duck-modal duck-modal--open" role="dialog" aria-modal="true" onClick={() => confirmBox.onNo?.()}>
          <div className="duck-modal__dialog duck-card duck-card--modal" role="document" onClick={(e)=>e.stopPropagation()}>
            <h3 className="duck-card__title">{confirmBox.title}</h3>
            <p className="duck-card__lead">{confirmBox.message}</p>
            <div className="duck-form__actions">
              <button className="duck-btn" onClick={confirmBox.onNo}>Cancel</button>
              <button className="duck-btn duck-btn--cta" onClick={confirmBox.onYes}>Confirm</button>
            </div>
          </div>
          <div className="duck-modal__backdrop" aria-hidden="true" />
        </div>
      )}

      {showAuthModal && (
        <div className="duck-modal duck-modal--open" role="dialog" aria-modal="true" onClick={() => setShowAuthModal(false)}>
          <div className="duck-modal__dialog duck-card duck-card--modal" role="document" onClick={(e)=>e.stopPropagation()}>
            <h3 className="duck-card__title">Authentication required</h3>
            <p className="duck-card__lead">{REACT_MSG}</p>
            <div className="duck-form__actions">
              <button
                onClick={() => { setShowAuthModal(false); navigate('/register'); }}
                className="duck-btn"
              >
                Register
              </button>
              <button
                onClick={() => { setShowAuthModal(false); navigate('/login'); }}
                className="duck-btn duck-btn--cta"
              >
                Sign in
              </button>
            </div>
          </div>
          <div className="duck-modal__backdrop" aria-hidden="true" />
        </div>
      )}
    </section>
  );
}
