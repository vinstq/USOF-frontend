import { api } from '../api/axios'; 

const START        = 'posts/START';
const ERROR        = 'posts/ERROR';
const SET          = 'posts/SET';
const SET_PAGE     = 'posts/SET_PAGE';
const SET_PARAMS   = 'posts/SET_PARAMS';
const SET_CURRENT  = 'posts/SET_CURRENT';
const PATCH_LOCAL  = 'posts/PATCH_LOCAL';
const ADD_ONE      = 'posts/ADD_ONE';
const UPSERT_ONE   = 'posts/UPSERT_ONE';

const initial = {
  list: [],
  total: 0,
  page: 1,
  limit: 10,
  sort: 'likes_desc', 
  category: 'all',
  search: '',
  loading: false,
  owner: undefined,
  error: null,
  current: null,
};

const pickId = (p) => p?.id ?? p?._id ?? p?.post_id ?? p?.uuid ?? null;

const deriveMyReaction = (p) => {
  if (!p) return null;
  return (
    p.myReaction ??
    p.userReaction ??
    p.my_vote ??
    (p.likedByMe ? 'like' : null) ??
    (p.dislikedByMe ? 'dislike' : null)
  );
};

const normalizePost = (p) => {
  const id = pickId(p);
  const metrics = p?.reactions || p?.votes || p?.metrics || {};
  return {
    ...p,
    id,
    likesCount: p?.likesCount ?? p?.likes ?? metrics.likes ?? 0,
    dislikesCount: p?.dislikesCount ?? p?.dislikes ?? metrics.dislikes ?? 0,
    myReaction: deriveMyReaction(p),
  };
};

const matchesId = (p, id) => {
  const pid = pickId(p);
  return pid && String(pid) === String(id);
};


const pickPost = (state, id) =>
  (state.posts.current && String(state.posts.current.id ?? state.posts.current._id) === String(id))
    ? state.posts.current
    : state.posts.list.find(p => String(p.id ?? p._id) === String(id));

const parseLikesCount = (data) => {
  if (typeof data === 'number') return data;
  if (Array.isArray(data)) return data.length;
  if (typeof data?.likes === 'number') return data.likes;
  if (typeof data?.count === 'number') return data.count;
  if (typeof data?.total === 'number') return data.total;
  if (typeof data?.data === 'number') return data.data;
  if (typeof data?.data?.likes === 'number') return data.data.likes;
  return 0;
};

const requireAuth = (dispatch, getState, msg = 'Увійдіть або зареєструйтесь, щоб залишити реакцію') => {
  const user = getState().auth?.user;
  if (!user) {
    if (typeof window !== 'undefined') alert(msg);
    return false;
  }
  return true;
};

export default function postsReducer(state = initial, action = { type: '@@INIT' }) {
  if (!action || typeof action.type === 'undefined') return state;

  switch (action.type) {
    case START:
      return { ...state, loading: true, error: null };

    case ERROR:
      return { ...state, loading: false, error: action.error };

    case SET:
      return { ...state, loading: false, list: action.list, total: action.total };

    case SET_PAGE:
      return { ...state, page: action.page };

    case SET_PARAMS:
      return { ...state, ...action.params };

    case SET_CURRENT:
      return { ...state, loading: false, current: action.post };

    case PATCH_LOCAL: {
      const { id, patch } = action;
      const patchOne = (p) => (p && matchesId(p, id) ? { ...p, ...patch } : p);
      return { ...state, current: patchOne(state.current), list: state.list.map(patchOne) };
    }

    case ADD_ONE: {
      const post = normalizePost(action.post);
      return { ...state, loading: false, list: [post, ...state.list], total: state.total + 1 };
    }

    case UPSERT_ONE: {
      const upd = normalizePost(action.post);
      const exists = state.list.some(p => matchesId(p, upd.id));
      const list = exists
        ? state.list.map(p => (matchesId(p, upd.id) ? { ...p, ...upd } : p))
        : [upd, ...state.list];
      const current = state.current && matchesId(state.current, upd.id)
        ? { ...state.current, ...upd }
        : state.current;
      return { ...state, loading: false, list, current };
    }

    default:
      return state;
  }
}

export const setPage   = (page)   => ({ type: SET_PAGE, page });
export const setParams = (params) => ({ type: SET_PARAMS, params });
export const patchPostLocal = (id, patch) => ({ type: PATCH_LOCAL, id, patch });

export const fetchPosts = () => async (dispatch, getState) => {
  dispatch({ type: START });
  try {
    const { page, limit, sort, category, search, date_from, date_to } = getState().posts;

    const params = {
      page,
      limit,
      ...(sort?.startsWith('date_') ? { sort: 'date', order: sort.endsWith('_asc') ? 'asc' : 'desc' }
                                : { sort: 'likes', order: sort?.endsWith('_asc') ? 'asc' : 'desc' }),
  ...(category && category !== 'all' ? { categories: category } : {}),
  ...(search ? { q: search } : {}),
  ...(date_from ? { date_from } : {}),
  ...(date_to   ? { date_to   } : {}),
    };

    const { data } = await api.get('/posts', { params });

    const itemsRaw =
      (Array.isArray(data) && data) ||
      data.items || data.rows || data.posts || data.data || [];

    const items = itemsRaw.map(p => normalizePost(p?.post ? { ...p.post } : p));

    const total =
      data.total ?? data.count ?? data.totalCount ?? data.meta?.total ?? items.length;

    dispatch({ type: SET, list: items, total });
  } catch (e) {
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  }
};

export const fetchPost = (id) => async (dispatch) => {
  dispatch({ type: START });
  try {
    const { data } = await api.get(`/posts/${encodeURIComponent(id)}`);
    const post = normalizePost(data);
    dispatch({ type: SET_CURRENT, post });
  } catch (e) {
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  }
};

export const fetchPostCommentsCount = (id) => async (dispatch) => {
  try {
    let count = 0;
    try {
      const { data } = await api.get(`/posts/${encodeURIComponent(id)}/comments/count`);
      count =
        (typeof data === 'number' && data) ||
        data?.count || data?.total || data?.data?.count || data?.data?.total || 0;
    } catch {
      const { data } = await api.get(`/posts/${encodeURIComponent(id)}/comments`);
      count =
        (Array.isArray(data) && data.length) ||
        data?.count || data?.total || data?.meta?.total ||
        (Array.isArray(data?.items) && data.items.length) ||
        (Array.isArray(data?.rows) && data.rows.length) ||
        (Array.isArray(data?.data) && data.data.length) ||
        0;
    }
    dispatch(patchPostLocal(id, { commentsCount: count }));
  } catch (_) {}
};

export const createPost = (form) => async (dispatch, getState) => {
  dispatch({ type: START });
  try {
    const authUser = getState().auth.user;
    if (!authUser) throw new Error('AUTH_REQUIRED');

    const body = {
      title: (form.title || '').trim(),
      content: (form.content || '').trim(),
      category_id: form.categoryId ?? form.category_id ?? null,
    };

    const resp = await api.post('/posts', body);
    const dto  = resp?.data;
    const post = normalizePost(dto?.post ?? dto?.data ?? dto);

    dispatch({ type: ADD_ONE, post });
    dispatch({ type: ERROR, error: null });
    return { ok: true, post };
  } catch (e) {
    const msg = e?.response?.data?.message || e.message;
    dispatch({ type: ERROR, error: msg });
    return { ok: false, message: msg };
  }
};

export const updatePost = (postId, payload) => async (dispatch) => {
  try {
    dispatch({ type: START });

    const body = {};
    if (typeof payload.title === 'string')   body.title = payload.title.trim();
    if (typeof payload.content === 'string') body.content = payload.content.trim();

    if (payload.category_id !== undefined && payload.category_id !== null && payload.category_id !== '') {
      body.category_id = Number(payload.category_id);
    }
    if (Array.isArray(payload.categories)) {
      body.categories = payload.categories.map(Number);
    }
    if (typeof payload.status === 'string') {
      body.status = payload.status;
    }

    Object.keys(body).forEach(k => {
      const v = body[k];
      if (v === '' || v === null || v === undefined) delete body[k];
    });

    const { data } = await api.patch(`/posts/${encodeURIComponent(postId)}`, body);
    const updated  = normalizePost(data?.post ?? data);

    dispatch({ type: UPSERT_ONE, post: updated });
    dispatch({ type: SET_CURRENT, post: updated });
    return { ok: true, data: updated };
  } catch (e) {
    const msg = e?.response?.data?.error?.message || e?.response?.data?.message || e.message;
    dispatch({ type: ERROR, error: msg });
    return { ok: false, message: msg };
  }
};

export const setPostStatus = (id, status) => async (dispatch) => {
  try {
    dispatch({ type: START });
    const { data } = await api.patch(`/posts/${encodeURIComponent(id)}/status`, { status });
    const updated  = normalizePost(data?.post ?? data);
    dispatch({ type: UPSERT_ONE, post: updated });
    dispatch({ type: SET_CURRENT, post: updated });
    return { ok: true, data: updated };
  } catch (e) {
    const msg = e?.response?.data?.error?.message || e?.response?.data?.message || e.message;
    dispatch({ type: ERROR, error: msg });
    return { ok: false, message: msg };
  }
};

export const togglePostStatus = ({ postId, isActive, categoryId, title, content }) =>
  async (dispatch, getState) => {
    const state = getState();
    const p = pickPost(state, postId) || {};

    const payload = {
      status: isActive ? 'active' : 'inactive',
    };

    if (typeof title === 'string')   payload.title = title;
    if (typeof content === 'string') payload.content = content;

    const resolvedCategoryId =
      categoryId ??
      p.category_id ??
      p.categoryId ??
      p.category?.id ??
      p.category?._id ??
      null;

    if (resolvedCategoryId != null) {
      payload.category_id = Number(resolvedCategoryId);
    }

    return await dispatch(updatePost(postId, payload));
  };

export const deletePost = (id) => async (dispatch) => {
  dispatch({ type: START });
  try {
    await api.delete(`/posts/${encodeURIComponent(id)}`);
    dispatch({ type: SET_CURRENT, post: null });
    dispatch(fetchPosts());
  } catch (e) {
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
    throw e;
  }
};

export const fetchPostLikes = (id) => async (dispatch, getState) => {
  try {
    const { data } = await api.get(`/posts/${encodeURIComponent(id)}/like`);
    const likeCount = parseLikesCount(data);

    const state = getState();
    const p = pickPost(state, id) || {};
    const base = p?.reactions || p?.votes || p?.metrics || {};

    dispatch(patchPostLocal(id, {
      likesCount: likeCount,
      likes: likeCount,
      reactions: { ...base, likes: likeCount },
    }));
  } catch (_) {}
};

export const likePost = (id) => async (dispatch, getState) => {
  if (!requireAuth(dispatch, getState)) return;

  const s = getState();
  const p = pickPost(s, id) || {};
  const base = p.reactions || p.votes || p.metrics || {};
  const my = p.myReaction ?? null;

  if (my === 'like') return;

  const prevLikes    = Number(p.likesCount ?? p.likes ?? base.likes ?? 0);
  const prevDislikes = Number(p.dislikesCount ?? p.dislikes ?? base.dislikes ?? 0);
  const prevScore    = Number(p.score ?? base.score ?? (prevLikes - prevDislikes));

  const nextLikes    = prevLikes + 1;
  const nextDislikes = my === 'dislike' ? Math.max(0, prevDislikes - 1) : prevDislikes;
  const nextScore    = prevScore + (my === 'dislike' ? 2 : 1);

  dispatch(patchPostLocal(id, {
    myReaction: 'like',
    likesCount: nextLikes, likes: nextLikes,
    dislikesCount: nextDislikes, dislikes: nextDislikes,
    score: nextScore,
    reactions: { ...base, likes: nextLikes, dislikes: nextDislikes, score: nextScore },
  }));

  try {
    await api.post(`/posts/${encodeURIComponent(id)}/like`, { type: 'like' });
    await dispatch(fetchPostLikes(id));
  } catch (e) {
    dispatch(patchPostLocal(id, {
      myReaction: my,
      likesCount: prevLikes, likes: prevLikes,
      dislikesCount: prevDislikes, dislikes: prevDislikes,
      score: prevScore,
      reactions: { ...base, likes: prevLikes, dislikes: prevDislikes, score: prevScore },
    }));
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  }
};

export const dislikePost = (id) => async (dispatch, getState) => {
  if (!requireAuth(dispatch, getState)) return;

  const s = getState();
  const p = pickPost(s, id) || {};
  const base = p.reactions || p.votes || p.metrics || {};
  const my = p.myReaction ?? null;

  if (my === 'dislike') return;

  const prevLikes    = Number(p.likesCount ?? p.likes ?? base.likes ?? 0);
  const prevDislikes = Number(p.dislikesCount ?? p.dislikes ?? base.dislikes ?? 0);
  const prevScore    = Number(p.score ?? base.score ?? (prevLikes - prevDislikes));

  const nextDislikes = prevDislikes + 1;
  const nextLikes    = my === 'like' ? Math.max(0, prevLikes - 1) : prevLikes;
  const nextScore    = prevScore - (my === 'like' ? 2 : 1);

  dispatch(patchPostLocal(id, {
    myReaction: 'dislike',
    dislikesCount: nextDislikes, dislikes: nextDislikes,
    likesCount: nextLikes, likes: nextLikes,
    score: nextScore,
    reactions: { ...base, likes: nextLikes, dislikes: nextDislikes, score: nextScore },
  }));

  try {
    await api.post(`/posts/${encodeURIComponent(id)}/dislike`, { type: 'dislike' });
    await dispatch(fetchPostLikes(id));
  } catch (e) {
    dispatch(patchPostLocal(id, {
      myReaction: my,
      dislikesCount: prevDislikes, dislikes: prevDislikes,
      likesCount: prevLikes, likes: prevLikes,
      score: prevScore,
      reactions: { ...base, likes: prevLikes, dislikes: prevDislikes, score: prevScore },
    }));
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  }
};
