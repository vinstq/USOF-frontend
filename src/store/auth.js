import api from '../api/axios';
import { getAvatarUrl } from '../utils/avatar';

const setAuthHeader = (token) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

const normalizeUser = (u) => {
  if (!u || typeof u !== 'object') return u;
  const avatar = getAvatarUrl(u, u.avatarVersion);
  return { ...u, avatar, avatarUrl: avatar };
};

const loadPersistedUser = () => {
  try {
    const s = localStorage.getItem('me');
    if (!s) return null;
    const u = JSON.parse(s);
    return normalizeUser(u);
  } catch {
    return null;
  }
};

const initial = {
  user: loadPersistedUser(), 
  role: 'guest',
  loading: false,
  error: null,
};

const ENDPOINTS = {
  ME: '/auth/me',
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  UPDATE_PROFILE: (id) => `/users/${id}`,
  UPLOAD_AVATAR: '/users/avatar',
  PASSWORD_RESET_SEND: '/auth/password-reset',
  PASSWORD_RESET_CONFIRM: (t) => `/auth/password-reset/${t}`,
};

const START    = 'auth/START';
const ERROR    = 'auth/ERROR';
const SET_USER = 'auth/SET_USER';
const LOGOUT   = 'auth/LOGOUT';

export default function authReducer(state = initial, action) {
  switch (action?.type) {
    case START:
      return { ...state, loading: true, error: null };

    case ERROR: {
      const val = action.error;
      const errMsg =
        val == null || val === ''
          ? null
          : (typeof val === 'string' ? val : (val?.message || val?.error || String(val)));
      return { ...state, loading: false, error: errMsg };
    }

    case SET_USER: {
      const user = normalizeUser(action.user);
      try { localStorage.setItem('me', JSON.stringify(user)); } catch {}
      return { ...state, loading: false, user, role: user?.role || 'user', error: null };
    }

    case 'auth/me_success': {
      const user = normalizeUser(action.payload?.user ?? action.payload);
      try { localStorage.setItem('me', JSON.stringify(user)); } catch {}
      return { ...state, loading: false, user, role: user?.role || 'user', error: null };
    }

    case LOGOUT: {
      try { localStorage.removeItem('me'); } catch {}
      return { user: null, role: 'guest', loading: false, error: null };
    }

    default:
      return state;
  }
}

const withNormalizedAvatar = (user) => {
  const avatar = getAvatarUrl(user, user.avatarVersion);
  return { ...user, avatar, avatarUrl: avatar };
};

const extractToken = (data) =>
  data?.token || data?.accessToken || data?.jwt || data?.data?.token || null;


export const login = (credentials) => async (dispatch) => {
  dispatch({ type: START });
  try {
    const { data } = await api.post(ENDPOINTS.LOGIN, credentials);
    const token = extractToken(data);
    if (!token) throw new Error('No token in login response');

    localStorage.setItem('token', token);
    setAuthHeader(token);
    await dispatch(me());
  } catch (e) {
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  }
};

export const register = (payload) => async (dispatch) => {
  try {
    const body = {
      login: (payload.login || '').trim(),
      full_name: (payload.full_name || '').trim(),
      email: (payload.email || '').trim(),
      password: payload.password || '',
      confirm_password: payload.confirm_password || '',
    };

    if (body.password.length < 6) {
      return { ok: false, message: 'Password must be at least 6 characters' };
    }

    const { data } = await api.post('/auth/register', body, {
      headers: { 'Content-Type': 'application/json' },
    });

    return { ok: true, data };
  } catch (e) {
    const rsp = e?.response?.data;
    const msg =
      rsp?.error?.message ||
      rsp?.message ||
      (Array.isArray(rsp?.errors) ? rsp.errors.join(', ') : null) ||
      e.message ||
      'Registration failed';
    return { ok: false, message: msg };
  }
};

export const me = () => async (dispatch, getState) => {  dispatch({ type: START });
  try {
    const { data } = await api.get('/auth/me');
    const rawUser = data?.data || data?.user || data;

    const user = normalizeUser(rawUser);
   dispatch({ type: SET_USER, user });
    return { ok: true, user };
  } catch (err) {
    const msg = err?.response?.data?.message || err.message;
    dispatch({ type: ERROR, error: msg });
    return { ok: false, message: msg };
  }
};


export const updateProfile = (patch) => async (dispatch, getState) => {
  try {
    const state = getState();
    const meUser = state.auth.user;
    if (!meUser?.id) throw new Error('No user');

    const allowed = ['login', 'full_name', 'email', 'password', 'role', 'access_code'];
    const body = {};
    for (const k of allowed) {
      if (patch[k] !== undefined && patch[k] !== null) body[k] = patch[k];
    }

    const { data } = await api.patch(`/users/${meUser.id}`, body, {
      headers: { 'Content-Type': 'application/json' },
    });

    const user = normalizeUser({ ...(getState().auth.user || {}), ...(data?.user ?? data) });
   dispatch({ type: SET_USER, user });
    return { ok: true, data };
  } catch (err) {
    const message =
      err?.response?.data?.message ||
      err?.response?.data?.error ||
      err?.message ||
      'Update failed';
    dispatch({ type: ERROR, error: message });
    return { ok: false, message };
  }
};

export const uploadAvatar = (file) => async (dispatch, getState) => {
  const meState = getState().auth.user;
  if (!meState?.id) return { ok:false, message:'AUTH_REQUIRED' };

  const fd = new FormData();
  fd.append('avatar', file);

  const applyUser = (uLike) => {
    const normalized = withNormalizedAvatar(uLike);
    const user = { ...normalized, avatarVersion: Date.now() }; // bust cache
    dispatch({ type: 'auth/SET_USER', user });
    try { localStorage.setItem('me', JSON.stringify(user)); } catch {}
  };

  try {
    const { data } = await api.patch('/users/avatar', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    const updatedUser = data?.user
      ? data.user
      : {
          ...meState,
          avatar: data?.avatar?.url || data?.url || data?.path || meState.avatar,
          avatar_path: data?.user?.avatar_path || data?.path || data?.url || meState.avatar_path,
        };

    applyUser(updatedUser);
    return { ok: true };
  } catch (e1) {
    try {
      const { data } = await api.post(`/users/${encodeURIComponent(meState.id)}/avatar`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const updatedUser = data?.user ?? {
        ...meState,
        avatar: data?.url || data?.path || meState.avatar,
        avatar_path: data?.user?.avatar_path || data?.path || data?.url || meState.avatar_path,
      };
      applyUser(updatedUser);
      return { ok: true };
    } catch (e2) {
      return { ok:false, message: e2.response?.data?.message || e1.response?.data?.message || e2.message || e1.message };
    }
  }
};

export const requestPasswordReset = (email) => async (dispatch) => {
  dispatch({ type: START });
  try {
    await api.post(ENDPOINTS.PASSWORD_RESET_SEND, { email });
    dispatch({ type: ERROR, error: null });
  } catch (e) {
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  }
};

export const confirmPasswordReset = ({ token, password }) => async (dispatch) => {
  dispatch({ type: START });
  try {
    await api.post(ENDPOINTS.PASSWORD_RESET_CONFIRM(token), { password });
    dispatch({ type: ERROR, error: null });
  } catch (e) {
    dispatch({ type: ERROR, error: e.response?.data?.message || e.message });
  }
};

export const logout = () => async (dispatch) => {
  try { await api.post(ENDPOINTS.LOGOUT); } catch (_) {}
  localStorage.removeItem('token');
  try { localStorage.removeItem('me'); } catch {}     
  setAuthHeader(null);
  dispatch({ type: LOGOUT });
};
