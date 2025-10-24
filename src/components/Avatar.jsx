import React from 'react';
import { getAvatarUrl } from '../utils/avatar';

export default function Avatar({ user, size = 40, className = '' }) {
  const url = user ? getAvatarUrl(user, user?.avatarVersion) : null;
  const initial = (user?.login || user?.username || 'U').slice(0,1).toUpperCase();

  if (url) {
    return (
      <img
        src={url}
        alt="avatar"
        width={size}
        height={size}
        className={className}
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }}
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
      />
    );
  }
  return (
    <div
      className={className}
      style={{
        width: size, height: size, borderRadius: '50%',
        display:'grid', placeItems:'center',
        background:'#f3f4f6', color:'#111827', fontWeight:700,
        border:'1px solid #e5e7eb'
      }}
      aria-label="avatar"
    >
      {initial}
    </div>
  );
}
