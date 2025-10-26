import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  likeComment,
  dislikeComment,
  clearCommentReaction,
  deleteComment,
  addComment,
  fetchCommentLikes,
  setCommentStatus,
} from '../store/comments';
import { fetchUserById } from '../store/users';
import { navigate } from '../router';
import { getAvatarUrl } from '../utils/avatar';
import '../styles/comment.css';

const formatDate = (raw) => {
  if (raw == null) return '';
  let n = Number(raw), d;
  if (!Number.isNaN(n)) {
    if (String(Math.trunc(n)).length === 10) n = n * 1000;
    d = new Date(n);
  } else {
    d = new Date(raw);
  }
  if (Number.isNaN(d.getTime())) return String(raw);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy}, ${hh}:${mi}`;
};

export default function Comment({
  node = {},
  postId,
  requireAuth: requireAuthProp,
  confirm,
}) {
  const dispatch  = useDispatch();
  const authUser  = useSelector((s) => s.auth.user);
  const usersById = useSelector((s) => s.users?.byId || {});

  const [replyOpen, setReplyOpen] = React.useState(false);
  const [replyText, setReplyText] = React.useState('');
  const replyTaRef = React.useRef(null);
  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const openAuthModal  = () => setAuthModalOpen(true);
  const closeAuthModal = () => setAuthModalOpen(false);

  const id = node?.id ?? node?._id ?? null;
  const authorId =
    node?.author_id ?? node?.user_id ?? node?.author?.id ?? node?.user?.id ?? null;

  React.useEffect(() => {
    if (authorId && !usersById[authorId]) {
      dispatch(fetchUserById(authorId));
    }
  }, [authorId, usersById, dispatch]);

  React.useEffect(() => {
    if (postId && id) {
      dispatch(fetchCommentLikes(postId, id));
    }
  }, [dispatch, postId, id]);

  if (id == null) return null;

  const selfAnchorId   = `comment-${id}`;
  const parentId =
    node.parent_id ?? node.parentId ?? node.reply_to_id ?? node.reply_to ?? node.inReplyToId ?? null;
  const parentAnchorId = parentId ? `comment-${parentId}` : null;

  const author = authorId ? usersById[authorId] : node.author || node.user || null;
  const login  = author?.login ?? author?.username ?? author?.name ?? 'user';
  const rawStatus =
    (node.status ?? node.state ?? (node.is_active ?? node.isActive ? 'active' : 'inactive')) || 'active';
  const status = String(rawStatus).toLowerCase() === 'active' ? 'active' : 'inactive';
  const isInactive = status !== 'active';
  const avatar = getAvatarUrl(author);
  const initial = login && login[0] ? login[0].toUpperCase() : 'U';

  const rawDate =
    node.published_at ?? node.publishedAt ??
    node.created_at   ?? node.createdAt   ??
    node.date         ?? null;

  const dateStr = formatDate(rawDate);

  const likesRaw    = node.likesCount ?? node.reactions?.likes;
  const dislikesRaw = node.dislikesCount ?? node.reactions?.dislikes;
  const hasLikes    = Number.isFinite(Number(likesRaw));
  const hasDislikes = Number.isFinite(Number(dislikesRaw));
  const likesDisplay    = hasLikes ? Number(likesRaw) : '…';
  const dislikesDisplay = hasDislikes ? Number(dislikesRaw) : '…';

  const my = node.myReaction ?? null;
  const isOwner  = !!(authUser && authorId && String(authUser.id) === String(authorId));
  const isAdmin  = authUser?.role === 'admin';
  const canDelete = isOwner || isAdmin;
  const canToggleStatus = isOwner || isAdmin;

  const requireAuth = () => {
    if (typeof requireAuthProp === 'function') return requireAuthProp();
    if (!authUser) { openAuthModal(); return false; }
    return true;
  };

  const onReplySubmit = (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    if (isInactive) return;
    if (!replyText.trim()) return;
    const parent_id = id;
    (async () => {
      const res = await dispatch(addComment(postId, { content: replyText.trim(), parent_id }));
      setReplyText('');
      setReplyOpen(false);
      const createdId = res?.item?.id ?? res?.item?._id;
      if (createdId) {
        const anchor = `comment-${createdId}`;
        setTimeout(() => {
          const el = document.getElementById(anchor);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 0);
      }
    })();
  };

  const doLike = () => {
    if (!postId) return;
    if (!requireAuth()) return;
    if (isInactive) return;
    if (my === 'like') dispatch(clearCommentReaction(postId, id));
    else dispatch(likeComment(postId, id));
  };

  const doDislike = () => {
    if (!postId) return;
    if (!requireAuth()) return;
    if (isInactive) return;
    if (my === 'dislike') dispatch(clearCommentReaction(postId, id));
    else dispatch(dislikeComment(postId, id));
  };

  const doDelete = async () => {
    if (!canDelete || !postId) return;
    const ok = confirm
      ? await confirm('Delete this comment?', 'Delete comment')
      : window.confirm('Delete this comment?');
    if (!ok) return;
    dispatch(deleteComment(postId, id));
  };

  const toggleStatus = async () => {
    if (!canToggleStatus || !postId || !id) return;
    const next = status === 'active' ? 'inactive' : 'active';
    await dispatch(setCommentStatus(postId, id, { status: next }));
    if (next !== 'active') setReplyOpen(false);
  };

  const parentAuthorId =
    node.parent?.author_id ?? node.parent?.user_id ??
    node.parent?.author?.id ?? node.parent?.user?.id ??
    node.inReplyTo?.author_id ?? node.inReplyTo?.user_id ??
    node.inReplyTo?.author?.id ?? node.inReplyTo?.user?.id ??
    node.reply_to_user_id ?? node.replyToUserId ?? null;

  const parentAuthorObj = parentAuthorId
    ? (usersById[parentAuthorId] || usersById[String(parentAuthorId)] || usersById[Number(parentAuthorId)])
    : null;

  const parentAuthorLogin =
    node.parent?.author?.login ?? node.parent?.author?.username ?? node.parent?.author?.name ??
    node.parent?.user?.login   ?? node.parent?.user?.username   ?? node.parent?.user?.name   ??
    node.inReplyTo?.author?.login ?? node.inReplyTo?.author?.username ?? node.inReplyTo?.author?.name ??
    node.inReplyTo?.user?.login   ?? node.inReplyTo?.user?.username   ?? node.inReplyTo?.user?.name   ??
    node.replyTo?.authorLogin ?? node.replyTo?.userLogin ??
    parentAuthorObj?.login ?? parentAuthorObj?.username ?? parentAuthorObj?.name ?? null;

  const content = node.content ?? node.text ?? node.body ?? '';

  const jumpToParent = (e) => {
    if (!parentAnchorId) return;
    e.preventDefault();
    const el = document.getElementById(parentAnchorId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const old = el.style.boxShadow;
      const oldTr = el.style.transition;
      el.style.transition = 'box-shadow 0.3s ease';
      el.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.45)';
      setTimeout(() => {
        el.style.boxShadow = old || 'none';
        el.style.transition = oldTr || '';
      }, 1200);
    } else {
      window.location.hash = parentAnchorId;
    }
  };

  return (
    <article id={selfAnchorId} className={`duck-comment ${isInactive ? 'is-muted' : ''}`}>
      <div className="duck-comment__ripples" aria-hidden="true" />

      <header className="duck-comment__head">
        <button
          className="duck-comment__avatar"
          title={`Open @${login} profile`}
          onClick={() => author?.id && navigate(`/profile/${author.id}`)}
        >
          {avatar ? <img src={avatar} alt={`${login} avatar`} /> : <span>{initial}</span>}
        </button>

        <div className="duck-comment__who">
          <div className="duck-comment__row">
            <b
              className="duck-comment__login"
              onClick={() => author?.id && navigate(`/profile/${author.id}`)}
              role="link"
              tabIndex={0}
            >
              @{login}
            </b>

            <span className={`duck-egg duck-egg--${status}`} title={`Status: ${status}`}>
               {status}
            </span>

            {parentId && (
              <span className="duck-comment__replyTag">
                Replying to{' '}
                <a href={`#${parentAnchorId}`} onClick={jumpToParent}>
                  @{parentAuthorLogin || 'comment'}
                </a>
              </span>
            )}
          </div>

          <div className="duck-comment__meta">
            {dateStr && <time dateTime={String(rawDate)}>{dateStr}</time>}
          </div>
        </div>

        {(isOwner || isAdmin) && (
          <div className="duck-comment__mod">
            <button
              className="duck-btn duck-btn--ghost duck-btn--xs"
              onClick={toggleStatus}
              title="Toggle status"
            >
              {status === 'active' ? 'Deactivate' : 'Activate'}
            </button>
            <button
              className="duck-btn duck-btn--danger duck-btn--xs"
              onClick={doDelete}
              title="Delete comment"
            >
              Delete
            </button>
          </div>
        )}
      </header>

      <div className="duck-comment__body">
        <p className="duck-comment__content">{String(content)}</p>
        <div className="duck-quackBubble" aria-hidden="true">quack!</div>
      </div>

      <footer className="duck-comment__actions">
        <button
          className="duck-chip"
          onClick={doLike}
          title={my === 'like' ? 'Remove like' : 'Like'}
          disabled={isInactive}
          aria-disabled={isInactive}
        >
          <span role="img" aria-label="like"> <img src="/assets/icons/like.svg" alt="" width="16" height="16" className="icon" /></span>
          <span className="duck-chip__num">{likesDisplay}</span>
        </button>

        <button
          className="duck-chip"
          onClick={doDislike}
          title={my === 'dislike' ? 'Remove dislike' : 'Dislike'}
          disabled={isInactive}
          aria-disabled={isInactive}
        >
          <span role="img" aria-label="dislike"> <img src="/assets/icons/dislike.svg" alt="" width="16" height="16" className="icon" /></span>
          <span className="duck-chip__num">{dislikesDisplay}</span>
        </button>

        <button
          className="duck-btn duck-btn--ghost duck-btn--xs"
          onClick={() => {
            if (!requireAuth()) return;
            if (isInactive) return;
            setReplyOpen(true);
            setTimeout(() => {
              replyTaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              replyTaRef.current?.focus();
            }, 0);
          }}
          disabled={isInactive}
          aria-disabled={isInactive}
        >
          {replyOpen ? 'Cancel' : 'Reply'}
        </button>
      </footer>

            {replyOpen && (
        <form onSubmit={onReplySubmit} className="duck-reply">
          <textarea
            rows={3}
            value={replyText}
            onChange={(e)=>setReplyText(e.target.value)}
            placeholder="Write a reply…"
            className="duck-reply__textarea"
            ref={replyTaRef}
          />
          <div className="duck-reply__actions">
            <button type="button" className="duck-btn" onClick={()=>setReplyOpen(false)}>Cancel</button>
            <button type="submit" className="duck-btn duck-btn--cta">Send</button>
          </div>
        </form>
      )}

      {Array.isArray(node.children) && node.children.length > 0 && (
        <div className="duck-comment__children">
          {node.children
            .slice()
            .sort((a, b) => {
              const likes = (n) => Number(n.likesCount ?? n.reactions?.likes ?? 0);
              const time  = (n) => {
                const t = n.published_at ?? n.publishedAt ?? n.created_at ?? n.createdAt ?? n.date ?? 0;
                const d = t ? new Date(t) : null;
                return d && !Number.isNaN(d.getTime()) ? d.getTime() : 0;
              };
              const dl = likes(b) - likes(a); // 1) за лайками (DESC)
              if (dl !== 0) return dl;
              return time(b) - time(a);       // 2) тай-брейк: новіші вище
            })
            .map((child) => (
              <Comment
                key={String(child.id ?? child._id)}
                node={child}
                postId={postId}
                requireAuth={requireAuthProp || requireAuth}
                confirm={confirm}
              />
            ))}
        </div>
      )}

      {authModalOpen && (
        <div
          className="duck-modal duck-modal--open"
          role="dialog"
          aria-modal="true"
          onClick={closeAuthModal}
        >
          <div
            className="duck-modal__dialog duck-card duck-card--modal"
            role="document"
            onClick={(e)=>e.stopPropagation()}
          >
            <h3 className="duck-card__title">Authentication required</h3>
            <p className="duck-card__lead">Log in or sign up to leave a reaction.</p>
            <div className="duck-form__actions">
              <button className="duck-btn" onClick={closeAuthModal}>Close</button>
              <button className="duck-btn" onClick={()=>{ closeAuthModal(); navigate('/register'); }}>Register</button>
              <button className="duck-btn duck-btn--cta" onClick={()=>{ closeAuthModal(); navigate('/login'); }}>Sign in</button>
            </div>
          </div>
          <div className="duck-modal__backdrop" aria-hidden="true" />
        </div>
      )}
    </article>
  );
}
