import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://localhost:3000/api',
});

const API_BASE = (() => {
  const raw = api?.defaults?.baseURL || '/';
  const url = new URL(raw, window.location.origin);
  const cleanPath = url.pathname.replace(/\/+/g, '/').replace(/\/api\/?$/, '').replace(/\/$/, '');
  return `${url.origin}${cleanPath}`;
})();
const withVersion = (u, v) => (v ? `${u}${u.includes('?') ? '&' : '?'}v=${v}` : u);

export const getAvatarUrl = (uOrPath, version) => {
  const raw =
    typeof uOrPath === 'string'
      ? uOrPath
      : (uOrPath?.avatarUrl ??
         uOrPath?.avatar ??
         uOrPath?.avatar_path ??
         uOrPath?.avatarPath ??
         uOrPath?.photo ??
         uOrPath?.image ?? null);

  if (!raw) return null;

  if (/^(https?:|blob:|data:)/i.test(raw)) return withVersion(raw, version);

  let p = String(raw)
    .replace(/^\/?api\//, '')  
    .replace(/^\/+/, '');

  if (p.startsWith('avatars/')) p = `uploads/${p}`;
  if (!p.startsWith('uploads/')) p = `uploads/${p}`;

  return withVersion(`${API_BASE}/${p}`, version);
};

api.interceptors.request.use((config) => {
  const url = new URL(config.url || '', api.defaults.baseURL);
  const path = url.pathname; 

  const noAuthPaths = [
    '/auth/login',
    '/auth/register',
    '/auth/request-reset',
    '/auth/password-reset',
    '/auth/confirm',
    '/auth/forgot',         
  ];

  const isPublicAuth = noAuthPaths.some(p => path.startsWith(p));
  const token = localStorage.getItem('token');

  if (token && !isPublicAuth) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }

  return config;
});

export default api;
