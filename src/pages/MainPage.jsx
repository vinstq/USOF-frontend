import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchPosts, setPage, setParams, createPost } from '../store/posts';
import PostCard from '../components/PostCard';
import Pagination from '../components/Pagination';
import { useRoute, navigate } from '../router';
import { fetchCategories } from '../store/categories';
import '../styles/main.css';

const SORTS = [
  { value: 'likes_desc', label: 'Most liked' },  
  { value: 'likes_asc',  label: 'Least liked' },
  { value: 'date_desc',  label: 'Newest' },
  { value: 'date_asc',   label: 'Oldest' },
];

export default function MainPage() {
  const dispatch = useDispatch();
  const { list, page, limit, total, sort, category, loading, search, date_from, date_to } = useSelector(s => s.posts);
  const { list: cats, loading: catsLoading, error: catsError } = useSelector(s => s.categories);
  const authUser = useSelector(s => s.auth.user);
  const { query } = useRoute([]);

  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [content, setContent] = React.useState('');
  const [categoryId, setCategoryId] = React.useState('');
  const [err, setErr] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => { dispatch(fetchCategories()); }, [dispatch]);

  React.useEffect(() => {
    const params = {};
    if (query.q !== undefined && query.q !== search) params.search = query.q;
    if (query.page) params.page = Number(query.page) || 1;
    if (query.limit) params.limit = Number(query.limit) || 10;
    if (query.sort) params.sort = query.sort;       
    if (query.date_from) params.date_from = String(query.date_from);
    if (query.date_to)   params.date_to   = String(query.date_to);
    if (query.category) params.category = String(query.category);
    if (Object.keys(params).length) dispatch(setParams(params));
  }, []);

  React.useEffect(() => { dispatch(fetchPosts()); }, [dispatch, page, limit, sort, category, search, date_from, date_to]);

const isoToUi = (iso) => {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return '';
  const [, yyyy, mm, dd] = m;
  const yy = String(Number(yyyy) % 100).padStart(2, '0');
  return `${dd}.${mm}.${yy}`;         
};

const uiToIso = (ui) => {
  if (!ui) return undefined;
  const m = /^(\d{2})\.(\d{2})\.(\d{2})$/.exec(ui.trim());
  if (!m) return undefined;
  const [, dd, mm, yy] = m;
  const yyyy = 2000 + Number(yy);     
  const d = new Date(yyyy, Number(mm) - 1, Number(dd));
  if (d.getFullYear() !== yyyy || d.getMonth() !== Number(mm) - 1 || d.getDate() !== Number(dd)) return undefined;
  return `${yyyy}-${mm}-${dd}`;        
};

const [dateFromUi, setDateFromUi] = React.useState(isoToUi(date_from));
const [dateToUi,   setDateToUi]   = React.useState(isoToUi(date_to));

React.useEffect(() => { setDateFromUi(isoToUi(date_from)); }, [date_from]);
React.useEffect(() => { setDateToUi(isoToUi(date_to)); }, [date_to]);

  const syncUrl = (patch) => {
    const q = {
      ...(search ? { q: search } : {}),
      ...(sort ? { sort } : {}),
      ...(date_from ? { date_from } : {}),
      ...(date_to   ? { date_to   } : {}),
      ...(category && category !== 'all' ? { category } : {}),
      ...(limit ? { limit } : {}),
      ...(page ? { page } : {}),
      ...patch
    };
    Object.keys(q).forEach(k => {
      if (q[k] === undefined || q[k] === null || q[k] === '' || (k === 'category' && q[k] === 'all')) delete q[k];
    });
    navigate('/', { query: q });
  };

React.useEffect(() => {
  const enhanced = new WeakSet();

  const enhanceOne = (sel) => {
    if (!sel || enhanced.has(sel)) return;
    enhanced.add(sel);

    const menu = document.createElement('div');
    const isInModal = !!sel.closest('.duck-modal');
    menu.className = 'duck-menu' + (isInModal ? ' duck-menu--inModal' : '');
    menu.style.display = 'none';
    document.body.appendChild(menu);

    const build = () => {
      menu.innerHTML = '';
      [...sel.options].forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'duck-menu__item';
        btn.textContent = opt.textContent;
        if (opt.selected) btn.setAttribute('aria-selected', 'true');
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          sel.selectedIndex = idx;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          close();
        });
        menu.appendChild(btn);
      });
    };

const position = () => {
  const r = sel.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const gutter = 8;            
  const below = vh - (r.top + r.height);
  const above = r.top;                   

  const desired = 280; 
  const openUp = below < 200 && above > below; 

  menu.classList.toggle('is-up', openUp);

  const left = Math.min(Math.max(gutter, r.left), Math.max(gutter, vw - r.width - gutter));
  menu.style.position = 'fixed';
  menu.style.left = left + 'px';
  menu.style.minWidth = r.width + 'px';
  menu.style.maxWidth = Math.max(r.width, 220) + 'px';

  if (openUp) {
    const maxH = Math.max(160, Math.min(desired, above - gutter));
    menu.style.maxHeight = maxH + 'px';
    menu.style.top = Math.max(gutter, r.top - maxH - 6) + 'px';
  } else {
    const maxH = Math.max(160, Math.min(desired, below - gutter));
    menu.style.maxHeight = maxH + 'px';
    menu.style.top = (r.top + r.height + 6) + 'px';
  }
};

const open = () => {
  build();
  position();                         
  menu.style.display = 'block';
  sel.setAttribute('aria-expanded', 'true');
  document.addEventListener('mousedown', onDocClick);
  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', onResize, true);
};


    const close = () => {
      menu.style.display = 'none';
      sel.removeAttribute('aria-expanded');
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };

    const onDocClick = (e) => {
      if (e.target === sel || menu.contains(e.target)) return;
      close();
    };
    const onResize = () => { if (menu.style.display === 'block') position(); };

    const onMouseDown = (e) => {
      e.preventDefault();
      (menu.style.display === 'block') ? close() : open();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); open(); }
      if (e.key === 'Escape') close();
    };

    sel.addEventListener('mousedown', onMouseDown);
    sel.addEventListener('keydown', onKeyDown);
    sel.addEventListener('change', build);

    const dispose = () => {
      sel.removeEventListener('mousedown', onMouseDown);
      sel.removeEventListener('keydown', onKeyDown);
      sel.removeEventListener('change', build);
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
      menu.remove();
    };

    sel._duckEnhanceDispose = dispose;
  };

  document.querySelectorAll('select.duck-select--enhanced').forEach(enhanceOne);

  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      m.addedNodes?.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (node.matches?.('select.duck-select--enhanced')) enhanceOne(node);
        node.querySelectorAll?.('select.duck-select--enhanced').forEach(enhanceOne);
      });
      m.removedNodes?.forEach((node) => {
        if (node.nodeType !== 1) return;
        const kill = (sel) => sel._duckEnhanceDispose?.();
        if (node.matches?.('select.duck-select--enhanced')) kill(node);
        node.querySelectorAll?.('select.duck-select--enhanced').forEach(kill);
      });
    }
  });
  mo.observe(document.body, { childList: true, subtree: true });

  return () => {
    mo.disconnect();
    document.querySelectorAll('select.duck-select--enhanced').forEach((sel) => sel._duckEnhanceDispose?.());
  };
}, []);
  const onSort = (e) => { const v = e.target.value; dispatch(setParams({ sort: v, page: 1 })); syncUrl({ sort: v, page: 1 }); };
  const onCategory = (e) => { const v = e.target.value; dispatch(setParams({ category: v, page: 1 })); syncUrl({ category: v !== 'all' ? v : undefined, page: 1 }); };
  const onLimit = (e) => { const v = Number(e.target.value); dispatch(setParams({ limit: v, page: 1 })); syncUrl({ limit: v, page: 1 }); };
  const onPage = (p) => { dispatch(setPage(p)); syncUrl({ page: p }); };

  React.useEffect(() => {
  if (!open) return;
  const onKey = (e) => e.key === 'Escape' && setOpen(false);
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}, [open]);

  const onDateFromUi = (e) => {
  const ui = e.target.value;
  setDateFromUi(ui);
  const iso = uiToIso(ui);
  const needResetTo = iso && date_to && date_to < iso;
  const patch = { date_from: iso, page: 1, ...(needResetTo ? { date_to: undefined } : {}) };
  dispatch(setParams(patch));
  syncUrl(patch);
};

const onDateToUi = (e) => {
  const ui = e.target.value;
  setDateToUi(ui);
  const iso = uiToIso(ui);
  if (iso && date_from && iso < date_from) return; 
  const patch = { date_to: iso, page: 1 };
  dispatch(setParams(patch));
  syncUrl(patch);
};

  const clearDates = () => {
    dispatch(setParams({ date_from: undefined, date_to: undefined, page: 1 }));
    syncUrl({ date_from: undefined, date_to: undefined, page: 1 });
  };
  const onCreate = async (e) => {
    e.preventDefault();
    setErr(null);
    if (!title.trim() || !content.trim() || !categoryId) {
      setErr('Заповни всі поля.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = { title: title.trim(), content: content.trim(), category_id: categoryId };
      await dispatch(createPost(payload));
      setTitle('');
      setContent('');
      setCategoryId('');
      setOpen(false);
    } catch (e2) {
      setErr(e2.response?.data?.message || e2.message);
    } finally {
      setSubmitting(false);
    }
  };
return (
    <section className="duck-home">
      <div className="duck-toolbar" aria-label="Posts controls">
        <div className="duck-filters">
  <label className="duck-field duck-field--inline">
  <span className="duck-label">Category</span>
  <select
    className="duck-input duck-select duck-select--enhanced"
    value={category ?? 'all'}         
    onChange={onCategory}           
    aria-label="Filter by category"
  >
    <option value="all">All</option>
    {!catsLoading && !catsError && cats.map((c) => {
      const id   = String(c.id ?? c._id ?? c.slug);
      const name = c.name ?? c.title ?? c.slug ?? `Category ${id}`;
      return <option key={id} value={id}>{name}</option>;
    })}
  </select>
</label>


          <label className="duck-field duck-field--inline">
  <span className="duck-label">From</span>
  <input
    className="duck-input duck-input--date"
    type="text"
    inputMode="numeric"
    placeholder="DD.MM.YY"
    value={dateFromUi}
    onChange={onDateFromUi}
    aria-label="From date (DD.MM.YY)"
  />
</label>

<label className="duck-field duck-field--inline">
  <span className="duck-label">To</span>
  <input
    className="duck-input duck-input--date"
    type="text"
    inputMode="numeric"
    placeholder="DD.MM.YY"
    value={dateToUi}
    onChange={onDateToUi}
    aria-label="To date (DD.MM.YY)"
  />
</label>

          {(date_from || date_to) && (
            <button
              type="button"
              className="duck-iconbtn"
              onClick={clearDates}
              title="Clear date filter"
              aria-label="Clear date filter"
            >✕</button>
          )}

          <label className="duck-field duck-field--inline">
            <span className="duck-label">Sort</span>
            <select
              className="duck-input duck-select duck-select--enhanced"
              value={sort}
              onChange={onSort}
              aria-label="Sort posts"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>

          <label className="duck-field duck-field--inline">
            <span className="duck-label">Per page</span>
            <select
              className="duck-input duck-select duck-select--enhanced"
              value={limit}
              onChange={onLimit}
              aria-label="Items per page"
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n} value={n}>{n}/page</option>
              ))}
            </select>
          </label>

          {authUser && (
            <button
              type="button"
              className="duck-btn duck-btn--cta duck-toolbar__createBtn"
              onClick={() => setOpen(true)}
            >
              + Create post
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="duck-loading">Loading…</div>
      ) : list.length === 0 ? (
        <div className="duck-empty">No posts found.</div>
      ) : (
        <div className="duck-posts">
          {list.map((p) => <PostCard key={p.id ?? p._id} post={p} />)}
        </div>
      )}

      <div className="duck-pagination">
        <Pagination page={page} limit={limit} total={total} onChange={onPage} />
      </div>

      {authUser && open && (
        <div
          className="duck-modal duck-modal--open"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cp-title"
        >
          <div
            className="duck-modal__dialog duck-card duck-card--modal"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="cp-title" className="duck-card__title">Create post</h3>

            <form className="duck-form duck-form--compact" onSubmit={onCreate} noValidate>
              <label className="duck-field">
                <span className="duck-label">Title</span>
                <input
                  className="duck-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title"
                  required
                  maxLength={140}
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Description</span>
                <textarea
                  className="duck-input duck-textarea"
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Description / Content"
                  required
                />
              </label>

              <label className="duck-field">
                <span className="duck-label">Category</span>
                <select
                  className="duck-input duck-select duck-select--enhanced"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                  aria-label="Select category"
                >
                  <option value="" disabled>
                    {catsLoading ? 'Loading categories…' : 'Choose category'}
                  </option>
                  {!catsLoading && !catsError && cats.map((c) => {
                    const id = String(c.id ?? c._id ?? c.slug);
                    const name = c.name ?? c.title ?? c.slug ?? `Category ${id}`;
                    return <option key={id} value={id}>{name}</option>;
                  })}
                </select>
              </label>

              {err && <div className="duck-error">{err}</div>}

              <div className="duck-form__actions">
                <button type="button" className="duck-btn" onClick={() => setOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="duck-btn duck-btn--cta" disabled={submitting}>
                  {submitting ? 'Creating…' : 'Create'}
                </button>
              </div>
            </form>
          </div>

          <div
            className="duck-modal__backdrop"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
        </div>
      )}
    </section>
  );
}