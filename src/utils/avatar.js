import api from '../api/axios';

const ORIGIN_BASE = (() => {
  const base = api?.defaults?.baseURL || window.location.origin;
  try {
    const u = new URL(base, window.location.origin);
    const pathname = u.pathname.replace(/\/api\/?$/, '').replace(/\/$/, '');
    return `${u.origin}${pathname}`;
  } catch {
    return window.location.origin;
  }
})();

export function getAvatarPath(u) {
  if (typeof u === 'string') return u;
  return (
    u?.avatar_path ??
    u?.avatarPath ??
    u?.avatar_url ??
    u?.avatarUrl ??
    u?.avatar ??
    u?.image ??
    u?.photo ??
    null
  );
}

function withV(url, v) {
  if (!v) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${encodeURIComponent(v)}`;
}

export function getAvatarUrl(uLike, version) {
  let raw = getAvatarPath(uLike);
  if (!raw) return null;

  if (/^(https?:)?\/\//i.test(raw) || raw.startsWith('blob:') || raw.startsWith('data:')) {
    return withV(raw, version);
  }

  raw = String(raw).replace(/^\/?api\/+/, '');

  let path = raw.replace(/^\/+/, '');
  if (/^uploads\//i.test(path)) {
    path = `/${path}`;
  } else if (/^avatars\//i.test(path)) {
    path = `/uploads/${path}`;
  } else {
    path = `/uploads/avatars/${path}`;
  }

  return withV(`${ORIGIN_BASE}${path}`, version);
}
