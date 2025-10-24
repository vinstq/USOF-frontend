import React from 'react';

const stripHash = () => (window.location.hash || '').replace(/^#/, '') || '/';

const parseQuery = (qs) => {
  const out = {};
  if (!qs) return out;
  qs.replace(/^\?/, '').split('&').filter(Boolean).forEach(pair => {
    const [k,v] = pair.split('=');
    out[decodeURIComponent(k)] = v ? decodeURIComponent(v) : '';
  });
  return out;
};

const compile = (pattern) => {
  let p = (typeof pattern === 'string' ? pattern : String(pattern || ''));
  if (!p) p = '/';
  if (!p.startsWith('/')) p = '/' + p;

  const keys = [];
  const regexStr = p
    .replace(/\/+$/,'') 
    .replace(/:[^/]+/g, (m) => { keys.push(m.slice(1)); return '([^/]+)'; });
  const regex = new RegExp('^' + (regexStr || '/') + '$');
  return { regex, keys };
};

export const navigate = (path, { replace=false, query } = {}) => {
  let full = path;
  if (query && typeof query === 'object') {
    const qs = Object.entries(query)
      .filter(([,v]) => v !== undefined && v !== null && v !== '')
      .map(([k,v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
    if (qs) full += (full.includes('?') ? '&' : '?') + qs;
  }
  const next = '#' + full;
  if (replace) window.location.replace(next);
  else window.location.hash = full;
};

export const useRoute = (routes) => {
  const [state, setState] = React.useState(() => resolve(stripHash(), routes));

  React.useEffect(() => {
    const onHash = () => setState(resolve(stripHash(), routes));
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) navigate('/', { replace: true });
    return () => window.removeEventListener('hashchange', onHash);
  }, [routes]);

  React.useEffect(() => { window.scrollTo(0, 0); }, [state.path]);

  return state; 
};

const resolve = (raw, routes) => {
  const [pathOnlyRaw, qs=''] = raw.split('?');
  const query = parseQuery(qs);
  const pathOnly = (!pathOnlyRaw || pathOnlyRaw === '/')
    ? '/'
    : pathOnlyRaw.replace(/\/+$/, '');

 const list = Array.isArray(routes) ? routes : [];
  for (const r of list) {
    const { regex, keys } = r._cmp || (r._cmp = compile(r.path));
    const m = pathOnly.match(regex);
    if (m) {
      const params = {};
      keys.forEach((k, i) => params[k] = decodeURIComponent(m[i+1]));
      return { path: pathOnly || '/', params, query, match: r };
    }
  }
  return { path: pathOnly || '/', params: {}, query, match: null };
};

export const Link = ({ to, query, replace=false, children, ...rest }) => (
  <a href={`#${to}`} onClick={(e)=>{ e.preventDefault(); navigate(to, { replace, query }); }} {...rest}>
    {children}
  </a>
);
