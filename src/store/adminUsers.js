import api from '../api/axios';

const initial = {
  items: [],
  loading: false,
  error: null,
  total: 0,
  page: 1,
  limit: 15,
};

const START   = 'adminUsers/start';
const FAIL    = 'adminUsers/fail';
const SETLIST = 'adminUsers/setlist';
const ADDONE  = 'adminUsers/addone';
const DELONE  = 'adminUsers/delone';

export default function adminUsers(state = initial, action) {
  switch (action.type) {
    case START:   return { ...state, loading: true, error: null };
    case FAIL:    return { ...state, loading: false, error: asMsg(action.error) || 'Error' };
    case SETLIST:
  return {
    ...state,
    loading: false,
    items: action.items,
    total: action.total ?? action.items.length,
    page:  action.page  ?? state.page,
    limit: action.limit ?? state.limit,
  };
    case ADDONE:  return { ...state, loading: false, items: [action.item, ...state.items], total: state.total + 1 };
    case DELONE:  return { ...state, loading: false, items: state.items.filter(u => String(u.id) !== String(action.id)), total: Math.max(0, state.total - 1) };
    default: return state;
  }
}
const asMsg = (e) => {
  if (typeof e === 'string') return e;
  if (e?.message && e?.code) return `${e.code}: ${e.message}`;
  if (e?.message) return String(e.message);
  try { return e ? JSON.stringify(e) : ''; } catch { return 'Unknown error'; }
};

export const fetchUsers = ({ page = 1, limit = 15 } = {}) => async (dispatch) => {
  dispatch({ type: START });
  try {
    const res = await api.get('/users', { params: { page, limit } });

    const items = Array.isArray(res.data?.items)
      ? res.data.items
      : Array.isArray(res.data)
      ? res.data
      : [];

    const total =
      res.data?.total ??
      Number(res.headers?.['x-total-count']) ??
      items.length;

    dispatch({ type: SETLIST, items, total, page, limit });
    return { ok: true, items, total };
  } catch (err) {
    const msg = asMsg(err?.response?.data) || asMsg(err) || 'Load failed';
    dispatch({ type: FAIL, error: msg });
    return { ok: false, message: msg };
  }
};

export const createUser = (payload) => async (dispatch) => {
  dispatch({ type: START });
  try {
    const { data } = await api.post('/users', payload, { headers: { 'Content-Type': 'application/json' } });
    dispatch({ type: ADDONE, item: data });
    return { ok: true, data };
  } catch (err) {
    const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || 'Create failed';
    dispatch({ type: FAIL, error: msg });
    return { ok: false, message: msg };
  }
};

export const deleteUserById = (id) => async (dispatch) => {
  dispatch({ type: START });
  try {
    await api.delete(`/users/${id}`);
    dispatch({ type: DELONE, id });
    return { ok: true };
  } catch (err) {
    const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || 'Delete failed';
    dispatch({ type: FAIL, error: msg });
    return { ok: false, message: msg };
  }
};
