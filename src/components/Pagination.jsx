import React from 'react';

export default function Pagination({ page, limit, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / Math.max(1, limit)));
  return (
    <nav aria-label="Pagination" style={{ display:'flex', gap:8, alignItems:'center' }}>
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>Prev</button>
      <span>{page} / {pages}</span>
      <button disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

