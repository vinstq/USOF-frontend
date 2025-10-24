import api from '../api/axios';

const START   = 'comments/START';
const ERROR   = 'comments/ERROR';
const SET     = 'comments/SET_BY_POST';
const PATCH   = 'comments/PATCH_ONE';
const REMOVE  = 'comments/REMOVE_ONE';
const ADD_INTO_PARENT = 'comments/ADD_INTO_PARENT'; 

const initial = {
  byPost: {},
  loading: false,
  error: null,
};

const CHILD_KEYS = ['children', 'replies', 'comments'];

function flattenComments(list) {
  const out = [];
  const walk = (arr, parentId = null) => {
    (arr || []).forEach((raw) => {
      if (!raw) return;
      const id = raw.id ?? raw._id;
      if (!id) return;

      const pid =
        raw.parent_id ?? raw.parentId ??
        raw.reply_to_id ?? raw.reply_to ?? raw.inReplyToId ??
        raw.parent?.id ?? raw.parent?._id ??
        raw.inReplyTo?.id ?? raw.inReplyTo?._id ??
        parentId ?? null;

      const copy = { ...raw };
      CHILD_KEYS.forEach((k) => delete copy[k]);
      if (pid != null) copy.parent_id = pid;

      out.push(copy);

      CHILD_KEYS.forEach((k) => {
        if (Array.isArray(raw[k]) && raw[k].length) {
          walk(raw[k], id);
        }
      });
    });
  };
  walk(list || []);
  return out;
}

function deepMap(nodes, fn) {
  if (!Array.isArray(nodes)) return nodes;
  return nodes.map(node => {
    const updated = fn(node) || node;
    let changed = false;
    const next = { ...updated };
    for (const key of CHILD_KEYS) {
      if (Array.isArray(updated[key])) {
        const mapped = deepMap(updated[key], fn);
        if (mapped !== updated[key]) {
          next[key] = mapped;
          changed = true;
        }
      }
    }
    return changed ? next : updated;
  });
}

function buildTree(list) {
  const flat = flattenComments(list);
  const byId = new Map();

  const haveIds = new Set();
  const needParentIds = new Set();

  const getPid = (n) =>
    n.parent_id ?? n.parentId ??
    n.reply_to_id ?? n.reply_to ?? n.inReplyToId ??
    n.parent?.id ?? n.parent?._id ??
    n.inReplyTo?.id ?? n.inReplyTo?._id ?? null;

  for (const n of flat) {
    const id = n.id ?? n._id;
    if (!id) continue;
    haveIds.add(String(id));
    const pid = getPid(n);
    if (pid != null) needParentIds.add(String(pid));
  }

  for (const pid of needParentIds) {
    if (!haveIds.has(pid)) {
      byId.set(pid, {
        id: isFinite(Number(pid)) ? Number(pid) : pid,
        parent_id: null,
        author_id: null,
        content: '(comment unavailable)',
        status: 'inactive',
        isGhost: true,
        children: [],
      });
    }
  }

  for (const n of flat) {
    const id = n.id ?? n._id;
    if (!id) continue;
    byId.set(String(id), { ...n, children: [] });
  }

  const roots = [];
  for (const n of byId.values()) {
    const pid = getPid(n);
    if (pid != null && byId.has(String(pid))) {
      byId.get(String(pid)).children.push(n);
    } else {
      roots.push(n);
    }
  }

  const likes = (x) => Number(x.likesCount ?? x.reactions?.likes ?? 0);
  const time  = (x) => {
    const t = x.published_at ?? x.publishedAt ?? x.created_at ?? x.createdAt ?? x.date ?? 0;
    const d = t ? new Date(t) : null;
    return d && !Number.isNaN(d.getTime()) ? d.getTime() : 0;
  };
  const sortKids = (arr) => {
    (arr || []).forEach((n) => sortKids(n.children));
    arr.sort((a, b) => {
      const dl = likes(b) - likes(a);
      return dl !== 0 ? dl : time(b) - time(a);
    });
  };
  sortKids(roots);

  return roots;
}

function patchOne(nodes, id, patch) {
  if (!Array.isArray(nodes)) return nodes;
  return deepMap(nodes, (n) =>
    String(n.id ?? n._id) === String(id) ? { ...n, ...patch } : n
  );
}

function removeOne(nodes, id) {
  if (!Array.isArray(nodes)) return nodes;
  const recur = (arr) =>
    arr
      .filter(n => String(n.id ?? n._id) !== String(id))
      .map(n => {
        const next = { ...n };
        for (const key of CHILD_KEYS) {
          if (Array.isArray(n[key])) next[key] = recur(n[key]);
        }
        return next;
      });
  return recur(nodes);
}

function addIntoParent(tree, parentId, item) {
  if (!parentId) {
    return [{ ...item, children: [] }, ...(tree || [])];
  }

  const pid = String(parentId);
  let inserted = false;

  const walk = (arr) => {
    return (arr || []).map(n => {
      const id = String(n.id ?? n._id);
      if (id === pid) {
        const children = Array.isArray(n.children) ? n.children.slice() : [];
        children.push({ ...item, children: [] }); 
        inserted = true;
        return { ...n, children };
      }
      if (n.children?.length) {
        const nextChildren = walk(n.children);
        if (inserted) return { ...n, children: nextChildren };
        return { ...n, children: nextChildren };
      }
      return n;
    });
  };

  const next = walk(tree || []);
  return inserted ? next : [{ ...item, children: [] }, ...next];
}

export default function reducer(state = initial, action) {
  switch (action.type) {
    case START:
      return { ...state, loading: true, error: null };

    case ERROR:
      return { ...state, loading: false, error: action.error || null };

    case SET: {
      const { postId, list } = action;
      return {
        ...state,
        loading: false,
        byPost: { ...state.byPost, [postId]: buildTree(list || []) }, 
      };
    }

    case ADD_INTO_PARENT: {
      const { postId, parentId, comment } = action;
      const curr = state.byPost[postId] || [];
      return {
        ...state,
        byPost: { ...state.byPost, [postId]: addIntoParent(curr, parentId, comment) },
      };
    }

    case PATCH: {
      const { postId, id, patch } = action;
      const curr = state.byPost[postId] || [];
      return {
        ...state,
        byPost: { ...state.byPost, [postId]: patchOne(curr, id, patch) },
      };
    }

    case REMOVE: {
      const { postId, id } = action;
      const curr = state.byPost[postId] || [];
      return {
        ...state,
        byPost: { ...state.byPost, [postId]: removeOne(curr, id) },
      };
    }

    default:
      return state;
  }
}

const setTree = (postId, list) => ({ type: SET, postId, list });
export const patchCommentLocal = (postId, id, patch) => ({ type: PATCH, postId, id, patch });
export const removeCommentLocal = (postId, id) => ({ type: REMOVE, postId, id });

export const fetchComments = (postId) => async (dispatch) => {
  dispatch({ type: START });
  try {
    const { data } = await api.get(`/posts/${encodeURIComponent(postId)}/comments`);
    const list =
      (Array.isArray(data) && data) ||
      (Array.isArray(data?.items) && data.items) ||
      (Array.isArray(data?.rows)  && data.rows)  ||
      (Array.isArray(data?.data)  && data.data)  ||
      [];
    dispatch(setTree(postId, list));
  } catch (e) {
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  }
};

export const addComment = (postId, payload) => async (dispatch) => {
  dispatch({ type: START });
  try {
    const { data } = await api.post(`/posts/${encodeURIComponent(postId)}/comments`, payload, {
      headers: { 'Content-Type': 'application/json' },
    });

    const created = data?.item ?? data?.data ?? data;
    const parentId =
      created.parent_id ?? created.parentId ??
      payload.parent_id ?? payload.parentId ??
      created.reply_to_id ?? created.reply_to ?? created.inReplyToId ?? null;

    dispatch({
      type: ADD_INTO_PARENT,
      postId,
      parentId: parentId || null,
      comment: created,
    });

    dispatch({ type: ERROR, error: null });
    return { ok: true, item: created }; 
  } catch (e) {
    const msg = e?.response?.data?.message || e.message;
    dispatch({ type: ERROR, error: msg });
    return { ok: false, message: msg };
  }
};

export const fetchCommentLikes = (postId, commentId) => async (dispatch) => {
  try {
    const { data } = await api.get(`/comments/${encodeURIComponent(commentId)}/like`);
    const likes    = Number(data?.likes ?? data?.likesCount ?? data?.data?.likes ?? data?.count ?? 0);
    const dislikes = Number(data?.dislikes ?? data?.dislikesCount ?? data?.data?.dislikes ?? 0);
    const score    = Number.isFinite(data?.score) ? Number(data.score) : (likes - dislikes);

    dispatch(patchCommentLocal(postId, commentId, {
      likesCount: likes,
      dislikesCount: dislikes,
      reactions: { likes, dislikes, score },
      score,
    }));
  } catch (_) {}
};

export const setCommentStatus = (postId, commentId, { status }) => async (dispatch) => {
  try {
    await api.patch(`/comments/${encodeURIComponent(commentId)}`, { status });
    dispatch(patchCommentLocal(postId, commentId, { status }));
    return { ok: true };
  } catch (err) {
    const msg = err?.response?.data?.message || err?.message || 'Failed to update status';
    return { ok: false, message: msg };
  }
};

export const reactComment = (postId, commentId, type) => async (dispatch, getState) => {
  const findInTree = (arr) => {
    for (const n of arr || []) {
      if (String(n.id ?? n._id) === String(commentId)) return n;
      if (Array.isArray(n.children)) {
        const found = findInTree(n.children);
        if (found) return found;
      }
    }
    return null;
  };

  const currTree = getState().comments.byPost[postId] || [];
  const node = findInTree(currTree) || {};
  const base = node.reactions || {};
  const prevLike  = Number(node.likesCount ?? base.likes ?? 0);
  const prevDis   = Number(node.dislikesCount ?? base.dislikes ?? 0);
  const prevMy    = node.myReaction ?? null;

  let nextLike = prevLike, nextDis = prevDis, nextMy = prevMy;

  if (type === 'like') {
    if (prevMy === 'like') { nextMy = null;     nextLike = Math.max(0, prevLike - 1); }
    else {                  nextMy = 'like';    nextLike = prevLike + 1; if (prevMy === 'dislike') nextDis = Math.max(0, prevDis - 1); }
  } else if (type === 'dislike') {
    if (prevMy === 'dislike') { nextMy = null;  nextDis = Math.max(0, prevDis - 1); }
    else {                     nextMy = 'dislike'; nextDis = prevDis + 1; if (prevMy === 'like') nextLike = Math.max(0, prevLike - 1); }
  } else if (type === 'none') {
    if (prevMy === 'like')    nextLike = Math.max(0, prevLike - 1);
    if (prevMy === 'dislike') nextDis  = Math.max(0, prevDis  - 1);
    nextMy = null;
  }

  dispatch(patchCommentLocal(postId, commentId, {
    myReaction: nextMy,
    likesCount: nextLike,
    dislikesCount: nextDis,
    reactions: { likes: nextLike, dislikes: nextDis, score: nextLike - nextDis }
  }));

  try {
    const url = `/comments/${encodeURIComponent(commentId)}/like`;
    if (type === 'none') await api.delete(url);
    else                 await api.post(url, { type });
  } catch (e) {
    dispatch(patchCommentLocal(postId, commentId, {
      myReaction: prevMy,
      likesCount: prevLike,
      dislikesCount: prevDis,
      reactions: { likes: prevLike, dislikes: prevDis, score: prevLike - prevDis }
    }));
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  } finally {
    dispatch(fetchCommentLikes(postId, commentId));
  }
};

export const likeComment = (postId, commentId) => reactComment(postId, commentId, 'like');
export const dislikeComment = (postId, commentId) => reactComment(postId, commentId, 'dislike');
export const clearCommentReaction = (postId, commentId) => reactComment(postId, commentId, 'none');

export const updateComment = (postId, commentId, payload) => async (dispatch) => {
  dispatch({ type: START });
  try {
    await api.patch(`/comments/${encodeURIComponent(commentId)}`, payload);
    dispatch(patchCommentLocal(postId, commentId, payload));
    dispatch({ type: ERROR, error: null });
  } catch (e) {
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  }
};

export const deleteComment = (postId, commentId) => async (dispatch) => {
  dispatch({ type: START });
  try {
    await api.delete(`/comments/${encodeURIComponent(commentId)}`);
    dispatch(removeCommentLocal(postId, commentId));
    dispatch({ type: ERROR, error: null });
  } catch (e) {
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  }
};
