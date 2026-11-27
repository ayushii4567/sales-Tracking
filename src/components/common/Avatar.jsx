import React, { useState } from 'react';

function getInitials(name) {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Avatar({ src, name, size = 'md', className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const imgFailed = Boolean(src && failedSrc === src);

  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-8 h-8 text-xs',
    lg: 'w-11 h-11 text-sm',
    xl: 'w-14 h-14 text-base'
  };

  const dims = sizeClasses[size] || sizeClasses.md;

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        onError={() => setFailedSrc(src)}
        className={`${dims} rounded-md object-cover border border-slate-200 bg-slate-100 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name || 'User'}
      className={`${dims} rounded-md bg-slate-800 text-white font-semibold flex items-center justify-center border border-slate-700/30 shrink-0 select-none ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
