import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { navigate } from '../router';
import { fetchPostLikes, fetchPostCommentsCount } from '../store/posts';
import { fetchUserById } from '../store/users';
import { fetchCategories } from '../store/categories';
import { getAvatarUrl } from '../utils/avatar';
import api from '../api/axios'; 
import '../styles/post-card.css'; 
import '../styles/global.css'; 

export default function PostCard({ post }) {
  const dispatch = useDispatch();

  const idRaw = post.id ?? post._id ?? null;
  const id = idRaw != null ? String(idRaw) : null;
  const authorId =
    post.author_id ?? post.user_id ?? post.author?.id ?? post.user?.id ?? null;

  const categoriesRaw = Array.isArray(post.categories) ? post.categories : [];
  const toId   = (c) => (c && typeof c === 'object' ? (c.id ?? c._id ?? c.slug ?? null) : c ?? null);
  const toName = (c) => (c && typeof c === 'object' ? (c.name ?? c.title ?? c.slug ?? null) : null);
  const firstCatIdFromArray   = toId(categoriesRaw[0]);
  const firstCatNameFromArray = toName(categoriesRaw[0]);
  const fallbackCategoryId =
    post.category_id ?? post.categoryId ?? post.category?._id ?? post.category?.id ?? null;
  const categoryId = firstCatIdFromArray ?? fallbackCategoryId;

  const metrics = post.reactions || post.votes || post.metrics || {};
  const likesFromList =
    post.likesCount ?? post.likes ?? metrics.likes;

  const commentsFromList =
    post.commentsCount ?? post.comments_count ?? post.commentsTotal ??
    (Array.isArray(post.comments) ? post.comments.length : undefined) ??
    metrics.comments;

  const rawStatus =
    String(post.status ?? post.state ?? (post.isActive ? 'active' : 'inactive'));
  const isActive = /^active|open|in\s*progress$/i.test(rawStatus);

  const postsSlice     = useSelector((s) => s.posts || {});
  const usersById      = useSelector((s) => s.users?.byId || {});
  const isAuthed       = useSelector((s) => !!s.auth?.user);
  const categoriesById = useSelector((s) => s.categories?.byId || {});
  const categoriesList = useSelector((s) => s.categories?.list || []);

  const likesMap =
    postsSlice.likesByPost ??
    postsSlice.postLikes ??
    postsSlice.reactionsByPost ??
    {};

  const commentsByPost = postsSlice.commentsCountByPost || {};

  const likesEntry =
    id != null
      ? (likesMap[id] ?? likesMap[Number(id)])
      : undefined;

  const likesFromStore =
    typeof likesEntry === 'number'
      ? likesEntry
      : (likesEntry?.likes ?? likesEntry?.data?.likes ?? undefined);

  const authorFromStore = authorId != null
    ? (usersById[authorId] ??
       usersById[String(authorId)] ??
       usersById[Number(authorId)])
    : null;
  const authorFromPost =
    post.author || post.user || {
      id:        (post.author_id ?? post.user_id ?? null),
      login:     (post.author_login ?? post.user_login ?? post.authorLogin ?? post.userLogin ??
                  post.author_username ?? post.user_username ?? post.username ?? post.login ?? null),
      username:  (post.author_username ?? post.user_username ?? null),
      name:      (post.author_name ?? post.user_name ?? null),
      full_name: (post.author_full_name ?? post.user_full_name ?? post.full_name ?? null),
      avatar:    (post.author_avatar ?? post.user_avatar ?? post.authorAvatar ?? post.userAvatar ??
                  post.author_avatar_url ?? post.user_avatar_url ?? null),
    };
  const author = authorFromStore || authorFromPost;
  const [authorPublic, setAuthorPublic] = React.useState(null);

  const [likesRemote, setLikesRemote] = React.useState(null);
  React.useEffect(() => {
    if (!id) return;
    if (likesFromStore != null) return;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get(`/posts/${encodeURIComponent(id)}/like`);
        if (!cancelled) setLikesRemote(data); 
      } catch (_) {}
    })();
    return () => { cancelled = true; };
  }, [id, likesFromStore]);

  React.useEffect(() => {
    if (!id) return;
    if (likesFromStore == null) {
      dispatch(fetchPostLikes(id));
    }
    if (
      commentsFromList === undefined &&
      commentsByPost[id] == null &&
      commentsByPost[Number(id)] == null
    ) {
      dispatch(fetchPostCommentsCount(id));
    }
    if (isAuthed && authorId) {
      const hasInlineAuthor =
        !!(post.author || post.user ||
           post.author_login || post.user_login ||
           post.author_name  || post.user_name);
      if (!authorFromStore && !hasInlineAuthor) {
        dispatch(fetchUserById(authorId));
      }
    }
    if (!isAuthed && authorId) {
      const inlineLogin =
        post.author?.login || post.user?.login ||
        post.author_login || post.user_login ||
        post.author_username || post.user_username ||
        post.username || post.login || null;
      if (!inlineLogin && !authorPublic) {
        (async () => {
          try {
            const { data } = await api.get(`/users/${encodeURIComponent(authorId)}`, {
              headers: { Authorization: undefined }
            });
            if (data && (data.login || data.username || data.name)) {
              setAuthorPublic(data);
            }
          } catch (_) {
          }
        })();
      }
    }
    if (categoryId && !firstCatNameFromArray) {
      dispatch(fetchCategories());
    }
  }, [id, authorId, categoryId, likesFromList, likesFromStore, commentsFromList]);

  const createdIso = React.useMemo(() => (
    post.published_at ?? post.publishedAt ??
    post.created_at   ?? post.createdAt   ??
    post.date         ?? post.created     ??
    post.updated_at   ?? post.updatedAt   ?? null
  ), [post]);

  const dateStr = React.useMemo(() => {
    if (!createdIso) return '';
    const d = new Date(createdIso);
    if (Number.isNaN(d.getTime())) return String(createdIso);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${dd}.${mm}.${yyyy}, ${hh}:${mi}`;
  }, [createdIso]);

  const likeCount = React.useMemo(() => {
    if (likesRemote?.likes != null) return Number(likesRemote.likes);
    if (likesFromStore != null)     return Number(likesFromStore);
    if (likesFromList != null)      return Number(likesFromList);
    return Number(post?.reactions?.likes ?? 0);
  }, [likesRemote, likesFromStore, likesFromList, post]);

  const commentCount = Number(
    commentsByPost[id] ??
    commentsByPost[Number(id)] ??
    commentsFromList ?? 0
  );

  const categoryObj =
    (firstCatNameFromArray ? categoriesRaw[0] : null) ||
    (categoryId && categoriesById[categoryId]) ||
    (categoryId && categoriesList.find((c) => String(c.id ?? c._id ?? c.slug) === String(categoryId))) ||
    post.category || null;

  const categoryName =
    firstCatNameFromArray ||
    categoryObj?.name || categoryObj?.title || post.categoryName || null;

  const authorLike = author || authorPublic || {};
  const authorLogin =
    authorLike?.login ??
    authorLike?.username ??
    authorLike?.name ??
    authorLike?.full_name ??
    'user';
  const version =
    authorLike?.avatarVersion ??
    authorLike?.avatarUpdatedAt ??
    authorLike?.updated_at ??
    authorLike?.updatedAt ??
    null;
 const authorAvatar = getAvatarUrl(authorLike, version);
  const [avatarBroken, setAvatarBroken] = React.useState(false);
  React.useEffect(() => { setAvatarBroken(false); }, [authorAvatar]);
  const initial = (authorLogin || 'U').slice(0, 1).toUpperCase();

  const openPost = () => { if (id) navigate(`/posts/${id}`); };
  const openAuthor = (e) => {
    e.stopPropagation();
    if (authorId) navigate(`/profile/${authorId}`);
  };
  const onKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPost();
    }
  };

  return (
    <article
      className="post-card"
      onClick={openPost}
      onKeyDown={onKey}
      tabIndex={0}
      role="button"
      aria-label={`Open post ${post?.title ?? ''}`}
    >
      {authorAvatar && !avatarBroken ? (
        <img
          className="post-avatar"
          src={authorAvatar}
          alt={`${authorLogin} avatar`}
          width={44}
          height={44}
          onClick={openAuthor}
          onError={() => setAvatarBroken(true)}
        />
      ) : (
        <div
          className="post-avatar post-avatar--fallback"
          title={authorLogin}
          onClick={openAuthor}
          aria-label={`${authorLogin} avatar`}
        >
          {initial}
        </div>
      )}

      <div className="post-main">
        <h3 className="post-title" title={post?.title}>{post?.title}</h3>

        <div className="post-meta">
          <span>
            by <strong className="post-author" onClick={openAuthor} role="link" tabIndex={-1}>@{authorLogin}</strong>
          </span>
          {dateStr && (
            <span>• <time dateTime={String(createdIso)}>{dateStr}</time></span>
          )}
        </div>

        {'description' in post && post.description ? (
          <p className="post-desc">{post.description}</p>
        ) : null}

        <div className="post-badges">
          <span className="badge badge--category" title="Category"> {categoryName || 'Uncategorized'}</span>
          <span className="badge" title="Likes"> <img src="/assets/icons/like.svg" alt="" width="16" height="16" className="icon" /> {likeCount}</span>
          <span className="badge" title="Comments"><img src="/assets/icons/comment.svg" alt="" width="16" height="16" className="icon" /> {commentCount}</span>
        </div>
      </div>

      <span
        className={`post-status ${isActive ? 'post-status--active' : 'post-status--inactive'}`}
        title={`Status: ${rawStatus}`}
      >
        {rawStatus}
      </span>
    </article>
  );
}
