import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setParams, fetchPosts } from '../store/posts';
import { navigate } from '../router';

export default function SearchBar() {
  const dispatch = useDispatch();
  const search = useSelector(s => s.posts.search);
  const timer = React.useRef(null);

  const onChange = (e) => {
    const v = e.target.value;
    dispatch(setParams({ search: v, page: 1 }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      navigate('/', { query: { q: v || undefined } });
      dispatch(fetchPosts());
    }, 300);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    navigate('/', { query: { q: search || undefined } });
    dispatch(setParams({ page: 1 }));
    dispatch(fetchPosts());
  };

  return (
    <form onSubmit={onSubmit} style={{ display:'flex', gap:8 }}>
      <input
        placeholder="Search posts…"
        value={search}
        onChange={onChange}
        aria-label="Search posts"
      />
      <button type="submit">Go</button>
    </form>
  );
}
